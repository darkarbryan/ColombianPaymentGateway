import { jest } from '@jest/globals';
import { HttpException } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import {
  rateLimitMiddleware,
  resetRateLimitBuckets,
} from './rate-limit.middleware';

describe('rateLimitMiddleware', () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  function run(method: string, path: string, ip = '203.0.113.10') {
    const next = jest.fn() as NextFunction;
    rateLimitMiddleware(
      { method, path, ip, socket: {} } as Request,
      {} as Response,
      next,
    );
    return next;
  }

  it('lets the platform health check through without counting it', () => {
    for (let index = 0; index < 130; index += 1) {
      expect(run('GET', '/api/v1/health')).toHaveBeenCalledWith();
    }
  });

  it('blocks a checkout burst from the same IP', () => {
    for (let index = 0; index < 10; index += 1) {
      expect(run('POST', '/api/v1/checkouts')).toHaveBeenCalledWith();
    }

    const blocked = run('POST', '/api/v1/checkouts');
    expect(blocked).toHaveBeenCalledWith(expect.any(HttpException));
    expect((blocked.mock.calls[0][0] as HttpException).getStatus()).toBe(429);
  });

  it('keeps separate limits for different IPs', () => {
    for (let index = 0; index < 10; index += 1) {
      run('POST', '/api/v1/checkouts', '203.0.113.10');
    }

    expect(run('POST', '/api/v1/checkouts', '203.0.113.11')).toHaveBeenCalledWith();
  });
});
