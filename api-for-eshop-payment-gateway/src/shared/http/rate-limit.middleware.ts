import { HttpException, HttpStatus } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const windowMs = 60000;
const defaultLimit = 120;
const checkoutLimit = 10;
const gatewayHealthLimit = 20;

type RateBucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, RateBucket>();

/** Limits requests per client IP to reduce denial of service. */
export function rateLimitMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const rule = readRateRule(request.method, request.path);
  if (!rule) {
    next();
    return;
  }

  const now = Date.now();
  pruneBuckets(now);
  const key = `${readClientIp(request)}:${rule.name}`;
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }

  current.count += 1;
  if (current.count > rule.limit) {
    next(new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS));
    return;
  }

  next();
}

/** Clears stored counters. Used by tests. */
export function resetRateLimitBuckets(): void {
  buckets.clear();
}

function readRateRule(
  method: string,
  path: string,
): { name: string; limit: number } | null {
  if (method === 'GET' && path === '/api/v1/health') {
    return null;
  }
  if (method === 'GET' && path === '/api/v1/health/payment-gateway') {
    return { name: 'gateway-health', limit: gatewayHealthLimit };
  }
  if (method === 'POST' && path === '/api/v1/checkouts') {
    return { name: 'checkout', limit: checkoutLimit };
  }
  return { name: 'default', limit: defaultLimit };
}

function readClientIp(request: Request): string {
  return request.ip || request.socket.remoteAddress || 'unknown';
}

function pruneBuckets(now: number): void {
  if (buckets.size < 10000) {
    return;
  }
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}
