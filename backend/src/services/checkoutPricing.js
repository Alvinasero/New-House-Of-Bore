import { AppError } from '../utils/AppError.js';

const MAX_AMOUNT_CENTS = 999999999999n;
export function moneyCents(value) {
  const text = typeof value?.toFixed === 'function' ? value.toFixed(2) : String(value ?? '0.00');
  const match = text.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) throw new AppError(500, 'PRICE_INVALID', 'A product or delivery price is not valid.');
  const cents = BigInt(match[1]) * 100n + BigInt((match[2] ?? '').padEnd(2, '0'));
  if (cents > MAX_AMOUNT_CENTS) throw new AppError(400, 'AMOUNT_TOO_LARGE', 'The order amount exceeds the supported KES limit.');
  return cents;
}

export const formatMoney = (cents) => `${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;

export function calculateOrderAmounts(lines, deliveryFee) {
  const subtotalCents = lines.reduce((sum, line) => sum + moneyCents(line.unitPrice) * BigInt(line.quantity), 0n);
  const feeCents = moneyCents(deliveryFee);
  if (subtotalCents > MAX_AMOUNT_CENTS || subtotalCents + feeCents > MAX_AMOUNT_CENTS) throw new AppError(400, 'AMOUNT_TOO_LARGE', 'The order amount exceeds the supported KES limit.');
  return { subtotal: formatMoney(subtotalCents), delivery_fee: formatMoney(feeCents), total_amount: formatMoney(subtotalCents + feeCents) };
}
