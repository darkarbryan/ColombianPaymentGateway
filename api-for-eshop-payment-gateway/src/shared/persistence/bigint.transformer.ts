/** Converts Postgres bigint strings to safe integer numbers. */
export const bigintTransformer = {
  to(value?: number | null): number | null | undefined {
    return value;
  },
  from(value?: string | number | null): number | null {
    if (value === null || value === undefined) {
      return null;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    if (!Number.isSafeInteger(parsed)) {
      throw new Error('Money value is outside the safe integer range');
    }
    return parsed;
  },
};
