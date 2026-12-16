import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

type DialogProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  narrow?: boolean;
};

export function Dialog({ title, subtitle, onClose, children, narrow = false }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const field = ref.current?.querySelector<HTMLElement>(
      'input:not([type="file"]):not([type="hidden"]):not([type="radio"]), select, textarea',
    );
    field?.focus();
    return () => previous?.focus?.();
  }, []);

  return (
    <div className="backdrop" onMouseDown={onClose}>
      <div
        className={narrow ? 'dialog dialog-narrow' : 'dialog'}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        ref={ref}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="dialog-head">
          <div>
            <h2 id="dialog-title">{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
