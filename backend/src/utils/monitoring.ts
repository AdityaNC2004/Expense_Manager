import type { Request } from 'express';

export const reportServerError = (error: unknown, req?: Request) => {
  const payload = {
    timestamp: new Date().toISOString(),
    method: req?.method,
    path: req?.originalUrl,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  };

  console.error('[monitoring]', JSON.stringify(payload));
};
