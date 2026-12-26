import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export const correlationHeader = 'x-correlation-id';

export type RequestWithCorrelation = Request & { correlationId: string };

/** Assigns a correlation id to every incoming request. */
export function correlationMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const incoming = request.header(correlationHeader);
  const correlationId =
    incoming && incoming.trim() !== '' ? incoming : randomUUID();
  (request as RequestWithCorrelation).correlationId = correlationId;
  response.setHeader(correlationHeader, correlationId);
  next();
}
