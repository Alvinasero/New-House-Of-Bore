import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../utils/AppError.js';

const MAX_QUANTITY = 99;
const GUEST_TTL_DAYS = 30;
const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
const nowPlusGuestTtl = () => new Date(Date.now() + GUEST_TTL_DAYS * 86400000);
const cents = (value) => {
  const fixed = typeof value?.toFixed === 'function' ? value.toFixed(2) : String(value ?? '0');
  const match = fixed.match(/^(-?)(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) throw new AppError(500, 'PRICE_INVALID', 'A product price is not available.');
  return BigInt(`${match[1]}${match[2]}${(match[3] ?? '').padEnd(2, '0')}`);
};
const money = (value) => { const amount = typeof value === 'bigint' ? value : cents(value); const sign = amount < 0n ? '-' : ''; const absolute = amount < 0n ? -amount : amount; return `${sign}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`; };
const available = (inventory) => Math.max(0, (inventory?.quantityAvailable ?? 0) - (inventory?.quantityReserved ?? 0));
const variantInclude = { product: { include: { category: true, images: { orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }], take: 1 } } }, inventory: true };
const cartInclude = { items: { orderBy: { addedAt: 'asc' }, include: { variant: { include: variantInclude } } } };

function productIsPurchasable(variant) { return Boolean(variant?.isActive && variant.product?.isActive && variant.product.category?.isActive); }
function pricedLine(item) {
  const variant = item.variant; const product = variant?.product;
  const unit = cents(variant?.price ?? product?.basePrice ?? '0.00'); const qty = BigInt(item.quantity);
  const inventory = variant?.inventory;
  const images = product?.images ?? [];
  const attributes = variant?.attributes && typeof variant.attributes === 'object' ? variant.attributes : {};
  return {
    cart_item_id: item.cartItemId, variant_id: variant?.variantId ?? item.variantId, product_id: product?.productId ?? null,
    name: product?.name ?? 'Unavailable product', slug: product?.slug ?? '', image: images[0]?.imageUrl ?? '',
    sku: variant?.sku ?? '', attributes, color: attributes.color ?? attributes.colour ?? attributes.Color ?? attributes.Colour ?? null,
    size: attributes.size ?? attributes.Size ?? null, quantity: item.quantity, unit_price: money(unit), line_total: money(unit * qty),
    available_quantity: available(inventory), is_available: productIsPurchasable(variant) && available(inventory) > 0,
  };
}
export function cartDto(cart, ownerType) {
  const items = (cart?.items ?? []).map(pricedLine);
  const subtotal = items.reduce((sum, item) => sum + cents(item.line_total), 0n);
  return { cart_id: cart?.cartId ?? null, status: cart?.status ?? 'active', ownership_type: ownerType, items, item_count: items.reduce((sum, item) => sum + item.quantity, 0), subtotal: money(subtotal), currency: 'KES', expires_at: cart?.expiresAt ?? null };
}

async function expireAbandonedGuestCarts(prisma, now = new Date()) {
  await prisma.cart.updateMany({ where: { customerId: null, guestToken: { not: null }, status: 'active', expiresAt: { lte: now } }, data: { status: 'expired' } });
}

async function serializable(prisma, operation) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try { return await prisma.$transaction(operation, { isolationLevel: 'Serializable' }); }
    catch (error) {
      if (attempt < 2 && ['P2034', 'P2002'].includes(error?.code)) continue;
      throw error;
    }
  }
}

async function currentVariant(tx, variantId) {
  const variant = await tx.productVariant.findUnique({ where: { variantId }, include: variantInclude });
  if (!variant) throw new AppError(404, 'VARIANT_NOT_FOUND', 'This product option is unavailable.');
  if (!variant.isActive || !variant.product?.isActive || !variant.product.category?.isActive) throw new AppError(409, 'PRODUCT_UNAVAILABLE', 'This product option is no longer available.');
  return variant;
}

async function ensureStock(tx, variant, quantity) {
  const stock = available(variant.inventory);
  if (stock < 1) throw new AppError(409, 'OUT_OF_STOCK', 'This product option is currently out of stock.', { available_quantity: 0 });
  if (quantity > stock) throw new AppError(409, 'INSUFFICIENT_STOCK', 'The requested quantity exceeds current availability.', { available_quantity: stock });
}

export function createCartService(prisma) {
  return {
    async expireAbandoned() { return expireAbandonedGuestCarts(prisma); },
    async guestCart(rawToken, create = true) {
      await expireAbandonedGuestCarts(prisma);
      if (rawToken) {
        const found = await prisma.cart.findFirst({ where: { guestToken: tokenHash(rawToken), customerId: null, status: 'active', expiresAt: { gt: new Date() } }, include: cartInclude });
        if (found) {
          await prisma.cart.update({ where: { cartId: found.cartId }, data: { expiresAt: nowPlusGuestTtl() } });
          return { cart: { ...found, expiresAt: nowPlusGuestTtl() }, rawToken, created: false };
        }
      }
      if (!create) return { cart: null, rawToken: null, created: false };
      const token = randomBytes(32).toString('base64url');
      const cart = await prisma.cart.create({ data: { guestToken: tokenHash(token), expiresAt: nowPlusGuestTtl() }, include: cartInclude });
      return { cart, rawToken: token, created: true };
    },
    async customerCart(customerId) {
      await expireAbandonedGuestCarts(prisma);
      let cart = await prisma.cart.findFirst({ where: { customerId, status: 'active' }, include: cartInclude });
      if (!cart) {
        try { cart = await prisma.cart.create({ data: { customerId }, include: cartInclude }); }
        catch (error) { if (error?.code !== 'P2002') throw error; cart = await prisma.cart.findFirst({ where: { customerId, status: 'active' }, include: cartInclude }); }
      }
      return cart;
    },
    async add(cartId, variantId, quantity) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) throw new AppError(400, 'INVALID_QUANTITY', `Quantity must be a whole number between 1 and ${MAX_QUANTITY}.`);
      await serializable(prisma, async (tx) => {
        const cart = await tx.cart.findUnique({ where: { cartId }, select: { cartId: true, status: true, expiresAt: true } });
        if (!cart || cart.status !== 'active' || (cart.expiresAt && cart.expiresAt <= new Date())) throw new AppError(404, 'CART_UNAVAILABLE', 'This cart is no longer available.');
        const variant = await currentVariant(tx, variantId);
        const existing = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });
        const nextQuantity = (existing?.quantity ?? 0) + quantity;
        if (nextQuantity > MAX_QUANTITY) throw new AppError(400, 'INVALID_QUANTITY', `A cart line cannot exceed ${MAX_QUANTITY} pieces.`);
        await ensureStock(tx, variant, nextQuantity);
        if (existing) await tx.cartItem.update({ where: { cartItemId: existing.cartItemId }, data: { quantity: nextQuantity } });
        else await tx.cartItem.create({ data: { cartId, variantId, quantity } });
        await tx.cart.update({ where: { cartId }, data: { updatedAt: new Date(), ...(cart.expiresAt ? { expiresAt: nowPlusGuestTtl() } : {}) } });
      });
    },
    async setQuantity(cartId, itemId, quantity) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) throw new AppError(400, 'INVALID_QUANTITY', `Quantity must be a whole number between 1 and ${MAX_QUANTITY}.`);
      await serializable(prisma, async (tx) => {
        const cart = await tx.cart.findUnique({ where: { cartId }, select: { status: true, expiresAt: true } });
        if (!cart || cart.status !== 'active' || (cart.expiresAt && cart.expiresAt <= new Date())) throw new AppError(404, 'CART_UNAVAILABLE', 'This cart is no longer available.');
        const item = await tx.cartItem.findFirst({ where: { cartItemId: itemId, cartId } });
        if (!item) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
        const variant = await currentVariant(tx, item.variantId); await ensureStock(tx, variant, quantity);
        await tx.cartItem.update({ where: { cartItemId: item.cartItemId }, data: { quantity } });
        await tx.cart.update({ where: { cartId }, data: { updatedAt: new Date(), ...(cart.expiresAt ? { expiresAt: nowPlusGuestTtl() } : {}) } });
      });
    },
    async remove(cartId, itemId) {
      await serializable(prisma, async (tx) => {
        const cart = await tx.cart.findUnique({ where: { cartId }, select: { status: true, expiresAt: true, guestToken: true } });
        if (!cart || cart.status !== 'active' || (cart.expiresAt && cart.expiresAt <= new Date())) throw new AppError(404, 'CART_UNAVAILABLE', 'This cart is no longer available.');
        const deleted = await tx.cartItem.deleteMany({ where: { cartItemId: itemId, cartId } });
        if (deleted.count !== 1) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.');
        await tx.cart.update({ where: { cartId }, data: { updatedAt: new Date(), ...(cart.guestToken ? { expiresAt: nowPlusGuestTtl() } : {}) } });
      });
    },
    async clear(cartId) {
      await serializable(prisma, async (tx) => {
        const cart = await tx.cart.findUnique({ where: { cartId }, select: { status: true, expiresAt: true, guestToken: true } });
        if (!cart || cart.status !== 'active' || (cart.expiresAt && cart.expiresAt <= new Date())) throw new AppError(404, 'CART_UNAVAILABLE', 'This cart is no longer available.');
        await tx.cartItem.deleteMany({ where: { cartId } });
        await tx.cart.update({ where: { cartId }, data: { updatedAt: new Date(), ...(cart.guestToken ? { expiresAt: nowPlusGuestTtl() } : {}) } });
      });
    },
    async getById(cartId) { return prisma.cart.findUnique({ where: { cartId }, include: cartInclude }); },
    async mergeGuest(rawToken, customerId) {
      await expireAbandonedGuestCarts(prisma);
      if (!rawToken) return { merged: false, cart: await this.customerCart(customerId) };
      const guestHash = tokenHash(rawToken);
      const result = await serializable(prisma, async (tx) => {
        const guest = await tx.cart.findFirst({ where: { guestToken: guestHash, customerId: null, status: 'active', expiresAt: { gt: new Date() } }, include: cartInclude });
        let customer = await tx.cart.findFirst({ where: { customerId, status: 'active' }, include: cartInclude });
        if (!customer) customer = await tx.cart.create({ data: { customerId }, include: cartInclude });
        if (!guest) return { guest: null, customer };
        if (guest.customerId) throw new AppError(409, 'CART_OWNER_MISMATCH', 'Guest cart cannot be merged into this account.');
        const currentItems = new Map(customer.items.map((item) => [item.variantId, item.quantity]));
        const conflicts = [];
        for (const item of guest.items) {
          let variant;
          try { variant = await currentVariant(tx, item.variantId); }
          catch (error) { if (!['VARIANT_NOT_FOUND', 'PRODUCT_UNAVAILABLE'].includes(error?.code)) throw error; variant = null; }
          const combined = (currentItems.get(item.variantId) ?? 0) + item.quantity;
          if (!variant || !variant.inventory || available(variant.inventory) < combined || combined > MAX_QUANTITY) conflicts.push({ variant_id: item.variantId, sku: item.variant?.sku ?? null, requested_quantity: combined, available_quantity: variant ? available(variant.inventory) : 0, reason: variant ? 'insufficient_stock' : 'product_unavailable' });
        }
        if (conflicts.length) throw new AppError(409, 'CART_MERGE_CONFLICT', 'Some guest cart items are no longer available in the requested quantity. Review the listed items and try again.', { conflicts });
        for (const item of guest.items) {
          const existing = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId: customer.cartId, variantId: item.variantId } } });
          const quantity = (existing?.quantity ?? 0) + item.quantity;
          if (existing) await tx.cartItem.update({ where: { cartItemId: existing.cartItemId }, data: { quantity } });
          else await tx.cartItem.create({ data: { cartId: customer.cartId, variantId: item.variantId, quantity } });
        }
        const converted = await tx.cart.update({ where: { cartId: guest.cartId }, data: { status: 'converted' }, include: cartInclude });
        const mergedCustomer = await tx.cart.findUnique({ where: { cartId: customer.cartId }, include: cartInclude });
        return { guest: converted, customer: mergedCustomer };
      });
      return { merged: Boolean(result.guest), cart: result.customer };
    },
  };
}

export { GUEST_TTL_DAYS, MAX_QUANTITY, tokenHash };
