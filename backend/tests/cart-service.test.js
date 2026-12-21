import test from 'node:test';
import assert from 'node:assert/strict';
import { cartDto, createCartService, tokenHash } from '../src/services/cartService.js';

test('guest carts store a hash of a cryptographically random token', async () => {
  let stored;
  const prisma = {
    cart: {
      updateMany: async () => ({ count: 0 }),
      findFirst: async () => null,
      create: async ({ data }) => { stored = data; return { cartId: 'cart-id', status: 'active', items: [], expiresAt: data.expiresAt }; },
    },
  };
  const result = await createCartService(prisma).guestCart(null);
  assert.equal(result.rawToken.length, 43);
  assert.equal(stored.guestToken, tokenHash(result.rawToken));
  assert.notEqual(stored.guestToken, result.rawToken);
});

test('cart response prices lines and subtotal with decimal-safe integer cents', () => {
  const cart = { cartId: 'cart', status: 'active', items: [{ cartItemId: 'item', variantId: 'variant', quantity: 3, variant: { variantId: 'variant', sku: 'SKU-1', isActive: true, price: null, attributes: { Size: 'M', colour: 'Olive' }, inventory: { quantityAvailable: 7, quantityReserved: 2 }, product: { productId: 'product', name: 'Linen Shirt', slug: 'linen-shirt', isActive: true, basePrice: { toFixed: () => '1200.10' }, category: { isActive: true }, images: [{ imageUrl: '/shirt.jpg' }] } } }] };
  const dto = cartDto(cart, 'guest');
  assert.equal(dto.items[0].unit_price, '1200.10');
  assert.equal(dto.items[0].line_total, '3600.30');
  assert.equal(dto.subtotal, '3600.30');
  assert.equal(dto.items[0].available_quantity, 5);
});

test('cart add checks stock and does not create a duplicate variant item', async () => {
  const calls = [];
  const tx = {
    cart: { findUnique: async () => ({ cartId: 'cart', status: 'active', expiresAt: null }), update: async () => ({}) },
    productVariant: { findUnique: async () => ({ variantId: 'variant', isActive: true, product: { isActive: true, category: { isActive: true } }, inventory: { quantityAvailable: 8, quantityReserved: 1 } }) },
    cartItem: { findUnique: async () => ({ cartItemId: 'line', quantity: 2 }), update: async (arg) => calls.push(arg), create: async (arg) => calls.push(arg) },
  };
  const prisma = { cart: { updateMany: async () => ({ count: 0 }) }, $transaction: (callback) => callback(tx) };
  await createCartService(prisma).add('cart', 'variant', 3);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].data.quantity, 5);
  assert.equal(calls[0].where.cartItemId, 'line');
});

test('cart add rejects quantities beyond current availability', async () => {
  let created = false;
  const tx = {
    cart: { findUnique: async () => ({ cartId: 'cart', status: 'active', expiresAt: null }) },
    productVariant: { findUnique: async () => ({ variantId: 'variant', isActive: true, product: { isActive: true, category: { isActive: true } }, inventory: { quantityAvailable: 3, quantityReserved: 1 } }) },
    cartItem: { findUnique: async () => null, create: async () => { created = true; } },
  };
  const prisma = { cart: { updateMany: async () => ({ count: 0 }) }, $transaction: (callback) => callback(tx) };
  await assert.rejects(createCartService(prisma).add('cart', 'variant', 3), (error) => error.code === 'INSUFFICIENT_STOCK' && error.details.available_quantity === 2);
  assert.equal(created, false);
});

test('guest cart merge combines matching variants and converts the guest cart atomically', async () => {
  const token = 'guest-token'; const updates = []; let converted = false;
  const variant = { variantId: 'variant', isActive: true, product: { isActive: true, category: { isActive: true } }, inventory: { quantityAvailable: 9, quantityReserved: 1 } };
  const customerCart = { cartId: 'customer-cart', customerId: 'customer', status: 'active', items: [{ cartItemId: 'customer-line', variantId: 'variant', quantity: 2 }] };
  const guestCart = { cartId: 'guest-cart', customerId: null, guestToken: tokenHash(token), status: 'active', expiresAt: new Date(Date.now() + 60000), items: [{ cartItemId: 'guest-line', variantId: 'variant', quantity: 3, variant: { sku: 'SKU-1' } }] };
  const tx = {
    cart: {
      findFirst: async ({ where }) => where.guestToken ? guestCart : customerCart,
      update: async ({ data }) => { if (data.status === 'converted') converted = true; return guestCart; },
      findUnique: async () => ({ ...customerCart, items: [{ ...customerCart.items[0], quantity: 5, variant }] }),
    },
    productVariant: { findUnique: async () => variant },
    cartItem: { findUnique: async () => customerCart.items[0], update: async (arg) => updates.push(arg), create: async () => assert.fail('expected duplicate line update') },
  };
  const prisma = { cart: { updateMany: async () => ({ count: 0 }) }, $transaction: (callback) => callback(tx) };
  const result = await createCartService(prisma).mergeGuest(token, 'customer');
  assert.equal(result.merged, true);
  assert.equal(result.cart.cartId, 'customer-cart');
  assert.equal(updates[0].data.quantity, 5);
  assert.equal(converted, true);
});

test('guest cart merge reports stock conflicts without converting the guest cart', async () => {
  const token = 'guest-token'; let converted = false;
  const tx = {
    cart: {
      findFirst: async ({ where }) => where.guestToken
        ? { cartId: 'guest-cart', status: 'active', expiresAt: new Date(Date.now() + 60000), items: [{ variantId: 'variant', quantity: 2, variant: { sku: 'SKU-1' } }] }
        : { cartId: 'customer-cart', status: 'active', items: [] },
      update: async () => { converted = true; },
    },
    productVariant: { findUnique: async () => ({ variantId: 'variant', isActive: true, product: { isActive: true, category: { isActive: true } }, inventory: { quantityAvailable: 1, quantityReserved: 0 } }) },
  };
  const prisma = { cart: { updateMany: async () => ({ count: 0 }) }, $transaction: (callback) => callback(tx) };
  await assert.rejects(createCartService(prisma).mergeGuest(token, 'customer'), (error) => error.code === 'CART_MERGE_CONFLICT' && error.details.conflicts[0].sku === 'SKU-1');
  assert.equal(converted, false);
});
