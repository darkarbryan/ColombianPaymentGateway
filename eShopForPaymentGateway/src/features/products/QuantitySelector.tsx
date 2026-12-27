import { IconButton, Stack, Typography } from '@mui/material';

type QuantitySelectorProps = {
  quantity: number;
  maxQuantity: number;
  disabled: boolean;
  onChange: (quantity: number) => void;
};

export function QuantitySelector({
  quantity,
  maxQuantity,
  disabled,
  onChange,
}: QuantitySelectorProps) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <IconButton
        aria-label="Disminuir cantidad"
        disabled={disabled || quantity <= 1}
        onClick={() => onChange(quantity - 1)}
      >
        −
      </IconButton>
      <Typography aria-live="polite">{quantity}</Typography>
      <IconButton
        aria-label="Aumentar cantidad"
        disabled={disabled || quantity >= maxQuantity}
        onClick={() => onChange(quantity + 1)}
      >
        +
      </IconButton>
    </Stack>
  );
}
