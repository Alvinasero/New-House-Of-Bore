import { z } from 'zod';
import { createCartService, cartDto, GUEST_TTL_DAYS } from '../services/cartService.js';
import { AppError } from '../utils/AppError.js';

const addSchema = z.object({ variant_id: z.string().uuid(), quantity: z.number().int().min(1).max(99) }).strict();
const quantitySchema = z.object({ quantity: z.number().int().min(1).max(99) }).strict();
function validated(schema, body) { const parsed = schema.safeParse(body); if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Please provide a valid variant and quantity.', { fields: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) }); return parsed.data; }
function itemId(req) { const parsed = z.string().uuid().safeParse(req.params.itemId); if (!parsed.success) throw new AppError(404, 'CART_ITEM_NOT_FOUND', 'Cart item was not found.'); return parsed.data; }
function setGuestCookie(res, token, env) { res.cookie('hob_guest_cart', token, { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: GUEST_TTL_DAYS * 86400000 }); }
function clearGuestCookie(res, env) { res.clearCookie('hob_guest_cart', { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax', path: '/' }); }

export function createCartController(prisma, env) {
  const cartService = createCartService(prisma);
  const respondGuest = async (req, res, operation) => {
    const result = await operation();
    if (result.rawToken) setGuestCookie(res, result.rawToken, env);
    res.json({ success: true, data: { cart: cartDto(result.cart, 'guest') } });
  };
  const findGuest = async (req) => {
    const result = await cartService.guestCart(req.cookies?.hob_guest_cart, true);
    return { ...result, cart: result.cart };
  };
  const findCustomer = (req) => cartService.customerCart(req.customer.customerId);
  const responseCustomer = async (req, res, operation) => { const cart = await operation(); res.json({ success: true, data: { cart: cartDto(cart, 'customer') } }); };
  return {
    guestGet: async (req, res) => respondGuest(req, res, () => findGuest(req)),
    guestAdd: async (req, res) => { const body = validated(addSchema, req.body); const state = await findGuest(req); if (state.rawToken) setGuestCookie(res, state.rawToken, env); await cartService.add(state.cart.cartId, body.variant_id, body.quantity); state.cart = await cartService.getById(state.cart.cartId); res.json({ success: true, data: { cart: cartDto(state.cart, 'guest') } }); },
    guestUpdate: async (req, res) => { const body = validated(quantitySchema, req.body); const state = await findGuest(req); if (state.rawToken) setGuestCookie(res, state.rawToken, env); await cartService.setQuantity(state.cart.cartId, itemId(req), body.quantity); state.cart = await cartService.getById(state.cart.cartId); res.json({ success: true, data: { cart: cartDto(state.cart, 'guest') } }); },
    guestRemove: async (req, res) => { const state = await findGuest(req); if (state.rawToken) setGuestCookie(res, state.rawToken, env); await cartService.remove(state.cart.cartId, itemId(req)); state.cart = await cartService.getById(state.cart.cartId); res.json({ success: true, data: { cart: cartDto(state.cart, 'guest') } }); },
    guestClear: async (req, res) => { const state = await findGuest(req); if (state.rawToken) setGuestCookie(res, state.rawToken, env); await cartService.clear(state.cart.cartId); state.cart = await cartService.getById(state.cart.cartId); res.json({ success: true, data: { cart: cartDto(state.cart, 'guest') } }); },
    customerGet: async (req, res) => responseCustomer(req, res, () => findCustomer(req)),
    customerAdd: async (req, res) => { const body = validated(addSchema, req.body); const cart = await findCustomer(req); await cartService.add(cart.cartId, body.variant_id, body.quantity); await responseCustomer(req, res, () => cartService.getById(cart.cartId)); },
    customerUpdate: async (req, res) => { const body = validated(quantitySchema, req.body); const cart = await findCustomer(req); await cartService.setQuantity(cart.cartId, itemId(req), body.quantity); await responseCustomer(req, res, () => cartService.getById(cart.cartId)); },
    customerRemove: async (req, res) => { const cart = await findCustomer(req); await cartService.remove(cart.cartId, itemId(req)); await responseCustomer(req, res, () => cartService.getById(cart.cartId)); },
    customerClear: async (req, res) => { const cart = await findCustomer(req); await cartService.clear(cart.cartId); await responseCustomer(req, res, () => cartService.getById(cart.cartId)); },
    merge: async (req, res) => { const result = await cartService.mergeGuest(req.cookies?.hob_guest_cart, req.customer.customerId); if (result.merged) clearGuestCookie(res, env); res.json({ success: true, data: { merged: result.merged, cart: cartDto(result.cart, 'customer') } }); },
  };
}
