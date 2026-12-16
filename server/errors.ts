import type { NextFunction, Request, Response } from 'express';

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code ?? codeForStatus(status);
  }
}

function codeForStatus(status: number): string {
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 413) return 'PAYLOAD_TOO_LARGE';
  if (status === 400) return 'VALIDATION';
  return 'INTERNAL';
}

type Boom = {
  type?: string;
  status?: number;
  message?: string;
};

export function errorHandler(err: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }

  const boom = err as Boom;
  if (boom?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Request body must be valid JSON.', code: 'VALIDATION' });
    return;
  }
  if (boom?.type === 'entity.too.large' || boom?.status === 413) {
    res.status(413).json({ error: 'Request is too large.', code: 'PAYLOAD_TOO_LARGE' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.', code: 'INTERNAL' });
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
