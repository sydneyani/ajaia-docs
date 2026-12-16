import { createApp } from './app.js';

const { app, dbPath } = createApp();
const port = resolvePort(process.env.PORT);

app.listen(port, () => {
  console.log(`Ajaia Docs is running at http://localhost:${port}`);
  console.log(`Database file: ${dbPath}`);
});

function resolvePort(raw: string | undefined): number {
  if (!raw) return 3000;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${raw}`);
  }
  return port;
}
