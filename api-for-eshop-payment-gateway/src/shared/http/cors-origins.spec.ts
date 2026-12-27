import { readCorsOrigins } from './cors-origins';

describe('readCorsOrigins', () => {
  it('keeps one origin and accepts a comma-separated list', () => {
    expect(readCorsOrigins('http://localhost:5173')).toEqual([
      'http://localhost:5173',
    ]);
    expect(
      readCorsOrigins(' https://shop.example , https://shop-preview.example '),
    ).toEqual(['https://shop.example', 'https://shop-preview.example']);
  });
});
