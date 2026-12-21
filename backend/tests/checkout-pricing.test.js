import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateOrderAmounts, formatMoney, moneyCents } from '../src/services/checkoutPricing.js';

test('checkout totals use integer cents for line and delivery calculations', () => {
  const totals = calculateOrderAmounts([{ unitPrice: '19.99', quantity: 3 }, { unitPrice: '0.10', quantity: 2 }], '250.05');
  assert.deepEqual(totals, { subtotal: '60.17', delivery_fee: '250.05', total_amount: '310.22' });
});

test('checkout accepts Prisma Decimal values and preserves two fractional digits', () => {
  const decimal = { toFixed: (digits) => { assert.equal(digits, 2); return '4200.50'; } };
  assert.equal(moneyCents(decimal), 420050n);
  assert.equal(formatMoney(420050n), '4200.50');
});
