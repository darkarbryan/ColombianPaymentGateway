import { formatCop } from './format-cop';

describe('formatCop', () => {
  it('formats the seed price in Colombian pesos', () => {
    expect(formatCop(11900000).replace(/\s/g, ' ')).toContain('119.000');
  });
});
