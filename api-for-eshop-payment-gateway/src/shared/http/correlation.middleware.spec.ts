import { jest } from '@jest/globals';
import { correlationMiddleware } from './correlation.middleware';

describe('correlationMiddleware', () => {
  it('keeps an incoming correlation id', () => {
    const request = {
      header: () => 'corr-in',
    };
    const setHeader = jest.fn();
    const next = jest.fn();

    correlationMiddleware(request as never, { setHeader } as never, next);

    expect((request as { correlationId?: string }).correlationId).toBe('corr-in');
    expect(setHeader).toHaveBeenCalledWith('x-correlation-id', 'corr-in');
    expect(next).toHaveBeenCalled();
  });

  it('creates a correlation id when the header is missing', () => {
    const request = {
      header: () => undefined,
    };
    const setHeader = jest.fn();

    correlationMiddleware(request as never, { setHeader } as never, jest.fn());

    expect((request as { correlationId?: string }).correlationId).toEqual(
      expect.any(String),
    );
  });

  it('creates a correlation id when the header is blank', () => {
    const request = {
      header: () => '   ',
    };

    correlationMiddleware(
      request as never,
      { setHeader: jest.fn() } as never,
      jest.fn(),
    );

    expect((request as { correlationId?: string }).correlationId).not.toBe('   ');
  });
});
