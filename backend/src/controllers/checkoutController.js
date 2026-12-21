import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
import { calculateOrderAmounts, formatMoney, moneyCents } from '../services/checkoutPricing.js';

const uuid = z.string().uuid();
const requiredUuid = (value, code, message) => { const result = uuid.safeParse(value); if (!result.success) throw new AppError(404, code, message); return result.data; };
const phoneSchema = z.string().trim().min(8).max(30).transform((input, ctx) => {
  const compact = input.replace(/[\s()-]/g, '');
  let normalized = compact;
  if (/^0[17]\d{8}$/.test(compact)) normalized = `+254${compact.slice(1)}`;
  else if (/^254[17]\d{8}$/.test(compact)) normalized = `+${compact}`;
  else if (/^\+[1-9]\d{7,14}$/.test(compact)) normalized = compact;
  else { ctx.addIssue({ code: 'custom', message: 'Enter a valid Kenyan or international phone number.' }); return z.NEVER; }
  return normalized;
});
const addressShape = {
  recipient_name: z.string().trim().min(2).max(150), phone: phoneSchema,
  county: z.string().trim().min(2).max(100), town: z.string().trim().min(1).max(100),
  area: z.string().trim().max(150).nullable().optional(), address_details: z.string().trim().min(5).max(3000),
};
const savedAddressSchema = z.object({ ...addressShape, is_default: z.boolean().optional() }).strict();
const checkoutSchema = z.object({ delivery_zone_id: uuid, delivery_address_id: uuid.optional(), delivery_address: z.object({ ...addressShape, delivery_instructions: z.string().trim().max(1000).nullable().optional(), building: z.string().trim().max(150).nullable().optional(), street: z.string().trim().max(200).nullable().optional() }).strict(), payment_method: z.enum(['mpesa', 'card', 'paypal']), payment_phone: phoneSchema.optional() }).strict().superRefine((body, ctx) => { if (body.payment_method === 'mpesa' && !body.payment_phone) ctx.addIssue({ code: 'custom', path: ['payment_phone'], message: 'An M-PESA phone number is required.' }); });
const orderCartInclude = { items: { orderBy: { addedAt: 'asc' }, include: { variant: { include: { product: { include: { category: true } }, inventory: true } } } } };
const twoDecimals = (value) => typeof value?.toFixed === 'function' ? value.toFixed(2) : String(value ?? '0.00');

function parse(schema, body) { const result = schema.safeParse(body); if (!result.success) throw new AppError(400, 'VALIDATION_ERROR', 'Please check the submitted checkout fields.', { fields: result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) }); return result.data; }
function orderNumber() { const date = new Date().toISOString().slice(0, 10).replaceAll('-', ''); return `HOB-${date}-${randomBytes(5).toString('hex').toUpperCase()}`; }
function available(inventory) { return Math.max(0, (inventory?.quantityAvailable ?? 0) - (inventory?.quantityReserved ?? 0)); }
function normalizeAddress(address, zone) { return { recipient_name: address.recipient_name, phone: address.phone, county: address.county, town: address.town, area: address.area || null, building: address.building || null, street: address.street || null, address_details: address.address_details, delivery_instructions: address.delivery_instructions || null, delivery_zone_id: zone.deliveryZoneId, delivery_zone_name: zone.zoneName }; }
function orderDto(order) {
  const latestPayment = order.payments?.[0];
  return { order_id: order.orderId, order_number: order.orderNumber, subtotal: twoDecimals(order.subtotal), delivery_fee: twoDecimals(order.deliveryFee), total_amount: twoDecimals(order.totalAmount), order_status: order.orderStatus, status: order.orderStatus, payment_status: order.paymentStatus, payment_method: latestPayment?.paymentMethod ?? null, delivery_address: order.deliveryAddress, order_items: (order.items ?? []).map((item) => ({ order_item_id: item.orderItemId, variant_id: item.variantId, product_name: item.productName, sku: item.sku, size: item.size, colour: item.colour, unit_price: twoDecimals(item.unitPrice), quantity: item.quantity, line_total: twoDecimals(item.lineTotal), subtotal: twoDecimals(item.lineTotal) })), delivery: order.delivery ? { delivery_id: order.delivery.deliveryId, delivery_status: order.delivery.deliveryStatus, tracking_number: order.delivery.trackingNumber, delivery_zone_id: order.delivery.deliveryZoneId } : null, created_at: order.createdAt, updated_at: order.updatedAt };
}
function zoneDto(zone) { return { delivery_zone_id: zone.deliveryZoneId, zone_name: zone.zoneName, county: zone.county, town: zone.town, delivery_fee: twoDecimals(zone.deliveryFee), is_active: zone.isActive }; }
function orderInclude() { return { items: { orderBy: { orderItemId: 'asc' } }, delivery: true, payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { paymentMethod: true } } }; }
async function serializable(prisma, fn) {
  for (let tries = 0; tries < 3; tries += 1) {
    try { return await prisma.$transaction(fn, { isolationLevel: 'Serializable' }); }
    catch (error) { if (tries < 2 && error?.code === 'P2034') continue; throw error; }
  }
}

export function createCheckoutController(prisma) {
  async function resolveAddress(tx, customerId, body) {
    if (body.delivery_address_id) {
      const stored = await tx.customerAddress.findFirst({ where: { addressId: body.delivery_address_id, customerId } });
      if (!stored) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'The selected saved address was not found in your account.');
      return { recipient_name: stored.recipientName, phone: phoneSchema.parse(stored.phone), county: stored.county, town: stored.town, area: stored.area, address_details: stored.addressDetails, delivery_instructions: body.delivery_address.delivery_instructions ?? null };
    }
    return body.delivery_address;
  }
  async function selectedZone(tx, zoneId, address) {
    const zone = await tx.deliveryZone.findUnique({ where: { deliveryZoneId: zoneId } });
    if (!zone || !zone.isActive) throw new AppError(400, 'DELIVERY_ZONE_UNAVAILABLE', 'The selected delivery zone is no longer available.');
    if (zone.county.toLowerCase() !== address.county.toLowerCase() || (zone.town && zone.town.toLowerCase() !== address.town.toLowerCase())) throw new AppError(400, 'DELIVERY_ZONE_MISMATCH', 'The selected delivery zone does not match the delivery address.');
    return zone;
  }
  async function validateCart(tx, customerId) {
    const customer = await tx.customer.findUnique({ where: { customerId }, select: { accountStatus: true } });
    if (!customer || customer.accountStatus !== 'active') throw new AppError(403, 'CUSTOMER_INACTIVE', 'This customer account cannot place an order.');
    const cart = await tx.cart.findFirst({ where: { customerId, status: 'active' }, include: orderCartInclude });
    if (!cart || !cart.items.length) throw new AppError(409, 'CART_EMPTY', 'Your active bag is empty. Add available items before placing an order.');
    const lines = [];
    for (const item of cart.items) {
      const variant = item.variant; const product = variant?.product;
      if (!variant || !variant.isActive || !product?.isActive || !product.category?.isActive) throw new AppError(409, 'PRODUCT_UNAVAILABLE', 'A product in your bag is no longer available.', { variant_id: item.variantId });
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) throw new AppError(409, 'INVALID_CART_QUANTITY', 'A bag item has an invalid quantity.', { variant_id: item.variantId });
      const stock = available(variant.inventory);
      if (stock < item.quantity) throw new AppError(409, 'INSUFFICIENT_STOCK', 'A bag item exceeds current availability.', { variant_id: item.variantId, sku: variant.sku, requested_quantity: item.quantity, available_quantity: stock });
      const unitPrice = variant.price ?? product.basePrice;
      const attrs = variant.attributes && typeof variant.attributes === 'object' ? variant.attributes : {};
      lines.push({ variantId: variant.variantId, productName: product.name, sku: variant.sku, size: String(attrs.size ?? attrs.Size ?? '').slice(0, 80) || null, colour: String(attrs.color ?? attrs.colour ?? attrs.Color ?? attrs.Colour ?? '').slice(0, 80) || null, unitPrice, quantity: item.quantity, lineTotal: formatMoney(moneyCents(unitPrice) * BigInt(item.quantity)) });
    }
    return { cart, lines };
  }
  async function createOrder(customerId, body) {
    const request = parse(checkoutSchema, body);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        return await serializable(prisma, async (tx) => {
          const { cart, lines } = await validateCart(tx, customerId);
          const address = await resolveAddress(tx, customerId, request);
          const zone = await selectedZone(tx, request.delivery_zone_id, address);
          const amounts = calculateOrderAmounts(lines, zone.deliveryFee);
          const snapshot = normalizeAddress(address, zone);
          const order = await tx.order.create({ data: { customerId, orderNumber: orderNumber(), subtotal: amounts.subtotal, deliveryFee: amounts.delivery_fee, totalAmount: amounts.total_amount, orderStatus: 'pending', paymentStatus: 'unpaid', deliveryAddress: snapshot, items: { create: lines.map((line) => ({ variantId: line.variantId, productName: line.productName, sku: line.sku, size: line.size, colour: line.colour, unitPrice: twoDecimals(line.unitPrice), quantity: line.quantity, lineTotal: line.lineTotal })) } }, include: { items: true } });
          await tx.delivery.create({ data: { orderId: order.orderId, deliveryZoneId: zone.deliveryZoneId, recipientName: address.recipient_name, phone: address.phone, deliveryAddress: snapshot, deliveryStatus: 'awaiting_dispatch' } });
          await tx.payment.create({ data: { orderId: order.orderId, paymentMethod: request.payment_method, provider: 'unconfigured', amount: amounts.total_amount, paymentStatus: 'pending', phoneNumber: request.payment_method === 'mpesa' ? request.payment_phone : null } });
          const closed = await tx.cart.updateMany({ where: { cartId: cart.cartId, customerId, status: 'active' }, data: { status: 'converted' } });
          if (closed.count !== 1) throw new AppError(409, 'CART_ALREADY_CHECKED_OUT', 'This bag has already been submitted. Refresh your bag before trying again.');
          return await tx.order.findUnique({ where: { orderId: order.orderId }, include: orderInclude() });
        });
      } catch (error) {
        if (error?.code === 'P2002' && attempt < 3) continue;
        throw error;
      }
    }
  }
  return {
    deliveryZones: async (req, res) => {
      const county = typeof req.query.county === 'string' ? req.query.county.trim() : '';
      const town = typeof req.query.town === 'string' ? req.query.town.trim() : '';
      let zones = await prisma.deliveryZone.findMany({ where: { isActive: true, ...(county ? { county: { equals: county, mode: 'insensitive' } } : {}) }, orderBy: [{ county: 'asc' }, { town: 'asc' }, { zoneName: 'asc' }] });
      if (town) { const matching = zones.filter((zone) => !zone.town || zone.town.toLowerCase() === town.toLowerCase()); zones = matching.filter((zone) => zone.town?.toLowerCase() === town.toLowerCase()).length ? matching.filter((zone) => zone.town?.toLowerCase() === town.toLowerCase()) : matching.filter((zone) => !zone.town); }
      res.json({ success: true, data: { zones: zones.map(zoneDto) } });
    },
    deliveryZone: async (req, res) => { const id = requiredUuid(req.params.id, 'DELIVERY_ZONE_NOT_FOUND', 'Delivery zone was not found.'); const zone = await prisma.deliveryZone.findFirst({ where: { deliveryZoneId: id, isActive: true } }); if (!zone) throw new AppError(404, 'DELIVERY_ZONE_NOT_FOUND', 'Delivery zone was not found.'); res.json({ success: true, data: { zone: zoneDto(zone) } }); },
    checkoutSummary: async (req, res) => {
      const { lines } = await validateCart(prisma, req.customer.customerId);
      const subtotal = calculateOrderAmounts(lines, '0.00').subtotal;
      let fee = null;
      if (req.query.delivery_zone_id) { const zone = await prisma.deliveryZone.findFirst({ where: { deliveryZoneId: String(req.query.delivery_zone_id), isActive: true } }); if (!zone) throw new AppError(400, 'DELIVERY_ZONE_UNAVAILABLE', 'The selected delivery zone is no longer available.'); fee = twoDecimals(zone.deliveryFee); }
      res.json({ success: true, data: { items: lines.map((line) => ({ variant_id: line.variantId, product_name: line.productName, sku: line.sku, quantity: line.quantity, unit_price: twoDecimals(line.unitPrice), line_total: line.lineTotal })), subtotal, delivery_fee: fee, total_amount: fee === null ? null : formatMoney(moneyCents(subtotal) + moneyCents(fee)), currency: 'KES' } });
    },
    checkout: async (req, res) => { const order = await createOrder(req.customer.customerId, req.body); res.status(201).json({ success: true, data: { order: orderDto(order) } }); },
    listOrders: async (req, res) => {
      const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1); const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
      const where = { customerId: req.customer.customerId, ...(req.query.status ? { orderStatus: String(req.query.status) } : {}), ...(typeof req.query.search === 'string' && req.query.search.trim() ? { orderNumber: { contains: req.query.search.trim(), mode: 'insensitive' } } : {}) };
      const [rows, total] = await Promise.all([prisma.order.findMany({ where, orderBy: { createdAt: req.query.sort === 'oldest' ? 'asc' : 'desc' }, skip: (page - 1) * limit, take: limit, include: orderInclude() }), prisma.order.count({ where })]);
      res.json({ success: true, data: { orders: rows.map(orderDto), pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } } });
    },
    getOrder: async (req, res) => {
      const value = req.params.orderId;
      const where = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value) ? { orderId: value } : { orderNumber: value };
      const order = await prisma.order.findFirst({ where: { ...where, customerId: req.customer.customerId }, include: orderInclude() });
      if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order was not found in your account.');
      res.json({ success: true, data: { order: orderDto(order) } });
    },
    createOrder,
    addressList: async (req, res) => { const addresses = await prisma.customerAddress.findMany({ where: { customerId: req.customer.customerId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] }); res.json({ success: true, data: { addresses: addresses.map(addressDto) } }); },
    addressCreate: async (req, res) => {
      const data = parse(savedAddressSchema, req.body);
      const address = await prisma.$transaction(async (tx) => {
        const count = await tx.customerAddress.count({ where: { customerId: req.customer.customerId } }); const makeDefault = data.is_default ?? count === 0;
        if (makeDefault) await tx.customerAddress.updateMany({ where: { customerId: req.customer.customerId, isDefault: true }, data: { isDefault: false } });
        return tx.customerAddress.create({ data: addressData(req.customer.customerId, data, makeDefault) });
      });
      res.status(201).json({ success: true, data: { address: addressDto(address) } });
    },
    addressUpdate: async (req, res) => {
      const addressId = requiredUuid(req.params.addressId, 'ADDRESS_NOT_FOUND', 'Saved address was not found.');
      const parsed = parse(savedAddressSchema.partial(), req.body); const current = await prisma.customerAddress.findFirst({ where: { addressId, customerId: req.customer.customerId } });
      if (!current) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Saved address was not found.');
      const address = await prisma.$transaction(async (tx) => {
        if (parsed.is_default === true) await tx.customerAddress.updateMany({ where: { customerId: req.customer.customerId, isDefault: true, addressId: { not: current.addressId } }, data: { isDefault: false } });
        return tx.customerAddress.update({ where: { addressId: current.addressId }, data: { ...(parsed.recipient_name !== undefined ? { recipientName: parsed.recipient_name } : {}), ...(parsed.phone !== undefined ? { phone: parsed.phone } : {}), ...(parsed.county !== undefined ? { county: parsed.county } : {}), ...(parsed.town !== undefined ? { town: parsed.town } : {}), ...(parsed.area !== undefined ? { area: parsed.area } : {}), ...(parsed.address_details !== undefined ? { addressDetails: parsed.address_details } : {}), ...(parsed.is_default !== undefined ? { isDefault: parsed.is_default } : {}) } });
      });
      res.json({ success: true, data: { address: addressDto(address) } });
    },
    addressDelete: async (req, res) => { const addressId = requiredUuid(req.params.addressId, 'ADDRESS_NOT_FOUND', 'Saved address was not found.'); const deleted = await prisma.customerAddress.deleteMany({ where: { addressId, customerId: req.customer.customerId } }); if (deleted.count !== 1) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Saved address was not found.'); res.json({ success: true, data: { deleted: true } }); },
  };
}

function addressDto(address) { return { address_id: address.addressId, recipient_name: address.recipientName, phone: address.phone, county: address.county, town: address.town, area: address.area, address_details: address.addressDetails, is_default: address.isDefault, created_at: address.createdAt, updated_at: address.updatedAt }; }
function addressData(customerId, data, isDefault) { return { customerId, recipientName: data.recipient_name, phone: data.phone, county: data.county, town: data.town, area: data.area ?? null, addressDetails: data.address_details, isDefault }; }
