import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, uniqueSlug, variantDto } from '../src/services/catalogueService.js';

test('catalogue slug generation normalizes names into URL-safe slugs', () => {
  assert.equal(slugify('  Écru Linen / Shirt  '), 'ecru-linen-shirt');
  assert.equal(slugify('!!!'), 'item');
});

test('variant response exposes the parent price when no override exists', () => {
  const dto = variantDto({ variantId: 'v', productId: 'p', sku: 'SKU-1', attributes: { Size: 'M', colour: 'Black' }, price: null, isActive: true, product: { basePrice: '1200.00' }, inventory: { quantityAvailable: 8, quantityReserved: 3 } }, true);
  assert.equal(dto.effective_price, '1200.00');
  assert.equal(dto.size, 'M');
  assert.equal(dto.color, 'Black');
  assert.equal(dto.inventory.available_quantity, 5);
});

test('slug generation resolves collisions without changing the existing record slug', async () => {
  const existing = new Set(['linen-shirt']);
  const model = { findUnique: async ({ where }) => existing.has(where.slug) ? { categoryId: 'other' } : null };
  assert.equal(await uniqueSlug(model, 'Linen Shirt', 'new'), 'linen-shirt-2');
  assert.equal(await uniqueSlug(model, 'Linen Shirt', 'other'), 'linen-shirt');
});
