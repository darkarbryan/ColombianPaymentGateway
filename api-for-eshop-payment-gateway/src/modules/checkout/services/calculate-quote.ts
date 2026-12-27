import { ChargeCode, ChargeValueType } from '../charge-codes';

export { ChargeValueType };

export type Charge = {
  code: string;
  valueType: ChargeValueType;
  defaultValue: number;
};

export type QuoteLineInput = {
  productId: string;
  quantity: number;
  unitPriceInCents: number;
};

export type QuoteLine = {
  productId: string;
  quantity: number;
  unitPriceInCents: number;
  subtotalInCents: number;
  taxRate: number;
  taxInCents: number;
};

export type QuoteBreakdown = {
  currency: string;
  lines: QuoteLine[];
  subtotalInCents: number;
  taxRate: number;
  taxInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
};

const supportedCharges: Record<ChargeCode, ChargeValueType> = {
  [ChargeCode.vat]: ChargeValueType.percentage,
  [ChargeCode.baseFee]: ChargeValueType.percentage,
  [ChargeCode.deliveryFee]: ChargeValueType.fixed,
};

/** Rounds a cent amount to whole pesos, half up. */
export function roundToPesosInCents(amountInCents: number): number {
  return Math.round(amountInCents / 100) * 100;
}

/** Calculates the checkout breakdown from current prices and charges. */
export function calculateQuote(input: {
  currency: string;
  lines: QuoteLineInput[];
  charges: Charge[];
  deliveryFeeInCents: number;
}): QuoteBreakdown {
  const vat = requireCharge(input.charges, ChargeCode.vat);
  const baseFee = requireCharge(input.charges, ChargeCode.baseFee);
  requireCharge(input.charges, ChargeCode.deliveryFee);

  const lines = input.lines.map((line) => {
    const subtotalInCents = line.unitPriceInCents * line.quantity;
    const baseInCents = roundToPesosInCents(
      (subtotalInCents * 10000) / (10000 + vat.defaultValue),
    );
    return {
      productId: line.productId,
      quantity: line.quantity,
      unitPriceInCents: line.unitPriceInCents,
      subtotalInCents,
      taxRate: vat.defaultValue,
      taxInCents: subtotalInCents - baseInCents,
    };
  });

  const subtotalInCents = lines.reduce(
    (sum, line) => sum + line.subtotalInCents,
    0,
  );
  const taxInCents = lines.reduce((sum, line) => sum + line.taxInCents, 0);
  const baseFeeInCents = roundToPesosInCents(
    (subtotalInCents * baseFee.defaultValue) / 10000,
  );
  const deliveryFeeInCents = input.deliveryFeeInCents;

  return {
    currency: input.currency,
    lines,
    subtotalInCents,
    taxRate: vat.defaultValue,
    taxInCents,
    baseFeeInCents,
    deliveryFeeInCents,
    totalInCents: subtotalInCents + baseFeeInCents + deliveryFeeInCents,
  };
}

function requireCharge(charges: Charge[], code: ChargeCode): Charge {
  const charge = charges.find((item) => item.code === code);
  if (!charge || charge.valueType !== supportedCharges[code]) {
    throw new Error(`Unsupported charge ${code}`);
  }
  return charge;
}
