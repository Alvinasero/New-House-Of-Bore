import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
import { moneyCents } from '../services/checkoutPricing.js';

const uuid = z.string().uuid();
const requestSchema = z.object({ orderId: uuid, phoneNumber: z.string().trim().min(8).max(30) }).strict();
const phoneSchema = z.string().trim().transform((input, ctx) => {
  const value = input.replace(/[\s()-]/g, '');
  if (/^0[17]\d{8}$/.test(value)) return `254${value.slice(1)}`;
  if (/^\+254[17]\d{8}$/.test(value)) return value.slice(1);
  if (/^254[17]\d{8}$/.test(value)) return value;
  ctx.addIssue({ code: 'custom', message: 'Enter a valid Kenyan M-PESA mobile number.' });
  return z.NEVER;
});
const safeText = (value, max = 150) => typeof value === 'string' ? value.slice(0, max) : null;
const amountText = (value) => typeof value?.toFixed === 'function' ? value.toFixed(2) : Number(value).toFixed(2);

function paymentDto(payment) {
  if (!payment) return null;
  return {
    payment_id: payment.paymentId, order_id: payment.orderId, payment_method: payment.paymentMethod,
    provider: payment.provider, amount: amountText(payment.amount), currency: 'KES', payment_status: payment.paymentStatus,
    phone: payment.phoneNumber, checkout_request_id: payment.checkoutRequestId,
    transaction_code: payment.transactionCode, failure_reason: payment.failureReason,
    created_at: payment.createdAt, paid_at: payment.paidAt,
  };
}
function orderDto(order) {
  return { order_id: order.orderId, order_number: order.orderNumber, total_amount: amountText(order.totalAmount), currency: 'KES', order_status: order.orderStatus, payment_status: order.paymentStatus, payment_method: order.payments?.[0]?.paymentMethod ?? null };
}
function callbackParts(body) {
  const callback = body?.Body?.stkCallback;
  if (!callback || typeof callback !== 'object' || Array.isArray(callback)) return null;
  const checkout = callback.CheckoutRequestID;
  const merchant = callback.MerchantRequestID;
  const result = callback.ResultCode;
  if (typeof checkout !== 'string' || checkout.length < 5 || checkout.length > 100 || typeof merchant !== 'string' || merchant.length > 100 || !Number.isInteger(Number(result))) return null;
  const metadata = callback.CallbackMetadata?.Item;
  const fields = Array.isArray(metadata) ? Object.fromEntries(metadata.filter((item) => item && typeof item.Name === 'string' && ['Amount', 'MpesaReceiptNumber', 'PhoneNumber'].includes(item.Name)).map((item) => [item.Name, item.Value])) : {};
  return { checkoutRequestId: checkout, merchantRequestId: merchant, resultCode: Number(result), resultDescription: safeText(callback.ResultDesc, 200), amount: fields.Amount, receipt: safeText(fields.MpesaReceiptNumber, 100), phone: fields.PhoneNumber };
}
function sanitizedEvent(parts, verification) {
  return {
    checkout_request_id: parts.checkoutRequestId,
    merchant_request_id: parts.merchantRequestId,
    callback_result_code: parts.resultCode,
    callback_result_description: parts.resultDescription,
    amount: parts.amount === undefined ? null : String(parts.amount).slice(0, 30),
    receipt: parts.receipt,
    phone_last_two: parts.phone ? String(parts.phone).slice(-2) : null,
    provider_query_result_code: verification?.ResultCode === undefined ? null : String(verification.ResultCode).slice(0, 30),
  };
}
function isSuccess(body) { return String(body?.ResultCode) === '0'; }

export function createPaymentController(prisma, daraja, notifications) {
  const reconciliationChecks = new Map();
  async function findOwnedOrder(customerId, orderValue) {
    const byId = uuid.safeParse(orderValue);
    const order = await prisma.order.findFirst({ where: { customerId, ...(byId.success ? { orderId: byId.data } : { orderNumber: orderValue }) }, include: { payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { paymentMethod: true } } } });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order was not found in your account.');
    return order;
  }
  async function findLatestDaraja(orderId) {
    return prisma.payment.findFirst({ where: { orderId, provider: 'daraja' }, orderBy: { createdAt: 'desc' } });
  }
  async function markAmbiguous(paymentId, message) {
    await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { paymentId } });
      if (!payment || ['successful', 'failed', 'cancelled', 'expired'].includes(payment.paymentStatus)) return;
      await tx.payment.update({ where: { paymentId }, data: { paymentStatus: 'reconciliation_required', failureReason: message.slice(0, 500) } });
      await tx.order.update({ where: { orderId: payment.orderId }, data: { paymentStatus: 'reconciliation_required' } });
    });
  }
  async function initiate(customerId, body) {
    if (!daraja.isConfigured()) throw new AppError(503, 'MPESA_NOT_CONFIGURED', 'M-PESA payment service is not configured. No payment was initiated.');
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'A valid order ID and M-PESA phone number are required.', { fields: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })) });
    const normalizedPhone = phoneSchema.safeParse(parsed.data.phoneNumber);
    if (!normalizedPhone.success) throw new AppError(400, 'VALIDATION_ERROR', 'Enter a valid Kenyan M-PESA mobile number.', { fields: [{ field: 'phoneNumber', message: normalizedPhone.error.issues[0].message }] });

    const attempt = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT order_id FROM orders WHERE order_id = ${parsed.data.orderId}::uuid AND customer_id = ${customerId}::uuid FOR UPDATE`;
      const order = await tx.order.findFirst({ where: { orderId: parsed.data.orderId, customerId }, include: { items: true } });
      if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order was not found in your account.');
      if (order.orderStatus === 'cancelled') throw new AppError(409, 'ORDER_CANCELLED', 'A cancelled order cannot be paid.');
      if (order.paymentStatus === 'successful') throw new AppError(409, 'ORDER_ALREADY_PAID', 'This order has already been paid.');
      if (!['pending', 'confirmed', 'processing'].includes(order.orderStatus)) throw new AppError(409, 'ORDER_NOT_PAYABLE', 'This order is not eligible for payment.');
      const amountCents = moneyCents(order.totalAmount);
      if (amountCents === 0n || amountCents % 100n !== 0n || amountCents / 100n > BigInt(Number.MAX_SAFE_INTEGER)) throw new AppError(400, 'MPESA_AMOUNT_INVALID', 'This order total cannot be represented by the M-PESA STK Push amount format.');
      const latest = await tx.payment.findFirst({ where: { orderId: order.orderId, provider: 'daraja' }, orderBy: { createdAt: 'desc' } });
      if (latest && ['pending', 'reconciliation_required'].includes(latest.paymentStatus)) throw new AppError(409, 'PAYMENT_ATTEMPT_IN_PROGRESS', 'A payment attempt is still being checked. Check its status before starting another prompt.');
      const payment = await tx.payment.create({ data: { orderId: order.orderId, paymentMethod: 'mpesa', provider: 'daraja', amount: amountText(order.totalAmount), paymentStatus: 'pending', phoneNumber: `+${normalizedPhone.data}` } });
      await tx.order.update({ where: { orderId: order.orderId }, data: { paymentStatus: 'pending' } });
      return { payment, order, amount: Number(amountCents / 100n) };
    }, { isolationLevel: 'Serializable' });

    try {
      const compactReference = `HOB${attempt.order.orderId.replaceAll('-', '').slice(0, 9)}`;
      const result = await daraja.initiateStkPush({ phoneNumber: normalizedPhone.data, amount: attempt.amount, accountReference: compactReference });
      if (String(result?.ResponseCode) !== '0' || typeof result?.CheckoutRequestID !== 'string' || typeof result?.MerchantRequestID !== 'string') {
        const detail = safeText(result?.ResponseDescription ?? result?.errorMessage ?? result?.ResponseMessage, 300) || 'The provider did not accept the payment request.';
        await prisma.$transaction(async (tx) => {
          await tx.payment.update({ where: { paymentId: attempt.payment.paymentId }, data: { paymentStatus: 'failed', failureReason: detail } });
          await tx.order.updateMany({ where: { orderId: attempt.order.orderId, paymentStatus: 'pending' }, data: { paymentStatus: 'failed' } });
        });
        throw new AppError(502, 'MPESA_REQUEST_REJECTED', 'M-PESA did not accept the payment request. You can retry after checking the order payment status.');
      }
      const payment = await prisma.payment.update({ where: { paymentId: attempt.payment.paymentId }, data: { merchantRequestId: result.MerchantRequestID, checkoutRequestId: result.CheckoutRequestID } });
      return { payment, order: attempt.order, message: 'Payment prompt sent. Check your phone and approve it with your M-PESA PIN.' };
    } catch (error) {
      if (error instanceof AppError && error.code === 'MPESA_REQUEST_REJECTED') throw error;
      await markAmbiguous(attempt.payment.paymentId, 'The STK Push response was ambiguous. Reconciliation is required before another attempt.');
      throw new AppError(503, 'MPESA_RECONCILIATION_REQUIRED', 'M-PESA may have received the request. Check payment status before trying again.');
    }
  }

  async function processCallback(body) {
    const parts = callbackParts(body);
    if (!parts) {
      const keys = body && typeof body === 'object' && !Array.isArray(body) ? Object.keys(body).slice(0, 20) : [];
      await prisma.paymentEvent.create({ data: { provider: 'daraja', payload: { malformed: true, top_level_keys: keys }, processingStatus: 'ignored', processedAt: new Date() } });
      return { accepted: true, ignored: true };
    }
    let payment = null;
    for (let attempt = 0; attempt < 5 && !payment; attempt += 1) {
      payment = await prisma.payment.findFirst({ where: { provider: 'daraja', checkoutRequestId: parts.checkoutRequestId } });
      if (!payment && attempt < 4) await new Promise((resolve) => setTimeout(resolve, 150));
    }
    const eventId = `stk-${parts.checkoutRequestId}`;
    let event;
    try {
      event = await prisma.paymentEvent.create({ data: { paymentId: payment?.paymentId ?? null, provider: 'daraja', providerEventId: eventId, checkoutRequestId: parts.checkoutRequestId, payload: sanitizedEvent(parts, null), processingStatus: 'received' } });
    } catch (error) {
      if (error?.code !== 'P2002') throw error;
      event = await prisma.paymentEvent.findFirst({ where: { provider: 'daraja', providerEventId: eventId } });
      if (!event || event.processingStatus === 'processed' || event.processingStatus === 'ignored' || event.processingStatus === 'received') return { accepted: true, duplicate: true };
    }
    if (!payment) {
      await prisma.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'ignored', processedAt: new Date() } });
      return { accepted: true, ignored: true };
    }
      if (parts.merchantRequestId !== payment.merchantRequestId) {
      await prisma.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'ignored', processedAt: new Date() } });
      return { accepted: true, ignored: true };
    }

    const callbackSuccess = parts.resultCode === 0;
    const callbackAmount = Number(parts.amount);
    const receiptValid = typeof parts.receipt === 'string' && /^[A-Z0-9]{8,20}$/i.test(parts.receipt);
    const amountMatches = Number.isFinite(callbackAmount) && Math.round(callbackAmount * 100) === Math.round(Number(payment.amount) * 100);
    const callbackPhone = String(parts.phone ?? '').replace(/\D/g, '');
    const expectedPhone = String(payment.phoneNumber ?? '').replace(/\D/g, '').replace(/^\+/, '');
    const phoneMatches = callbackSuccess ? Boolean(callbackPhone && expectedPhone && callbackPhone === expectedPhone) : true;

    let query;
    try { query = await daraja.queryStkPush(parts.checkoutRequestId); }
    catch {
      await prisma.$transaction(async (tx) => {
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { payload: sanitizedEvent(parts, null), processingStatus: 'failed' } });
        if (payment.paymentStatus === 'pending') {
          await tx.payment.update({ where: { paymentId: payment.paymentId }, data: { paymentStatus: 'reconciliation_required', failureReason: 'Provider status query was unavailable after callback.' } });
          await tx.order.update({ where: { orderId: payment.orderId }, data: { paymentStatus: 'reconciliation_required' } });
        }
      });
      return { accepted: true, reconciliation_required: true };
    }
    if (String(query?.ResponseCode) !== '0' || query?.ResultCode === undefined) {
      await prisma.$transaction(async (tx) => {
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { payload: sanitizedEvent(parts, query), processingStatus: 'failed' } });
        await tx.payment.updateMany({ where: { paymentId: payment.paymentId, paymentStatus: 'pending' }, data: { paymentStatus: 'reconciliation_required', failureReason: 'Daraja status query did not return a final result.' } });
        await tx.order.updateMany({ where: { orderId: payment.orderId, paymentStatus: 'pending' }, data: { paymentStatus: 'reconciliation_required' } });
      });
      return { accepted: true, reconciliation_required: true };
    }
    if (String(query.ResultCode) === '4999' || /processing|in progress|being processed/i.test(String(query.ResultDesc ?? ''))) {
      await prisma.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { payload: sanitizedEvent(parts, query), processingStatus: 'failed' } });
      return { accepted: true, pending: true };
    }
    const providerSuccess = isSuccess(query);
    const agreement = (providerSuccess && callbackSuccess) || (!providerSuccess && !callbackSuccess && String(query.ResultCode) === String(parts.resultCode));

    try { await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT payment_id FROM payments WHERE payment_id = ${payment.paymentId}::uuid FOR UPDATE`;
      const locked = await tx.payment.findUnique({ where: { paymentId: payment.paymentId } });
      if (!locked) {
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'ignored', processedAt: new Date() } });
        return;
      }
      if (locked.paymentStatus === 'successful') {
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'processed', processedAt: new Date(), payload: sanitizedEvent(parts, query) } });
        return;
      }
      if (!agreement) {
        await tx.payment.update({ where: { paymentId: locked.paymentId }, data: { paymentStatus: 'reconciliation_required', failureReason: 'Callback and provider query results did not agree.' } });
        await tx.order.update({ where: { orderId: locked.orderId }, data: { paymentStatus: 'reconciliation_required' } });
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'failed', payload: sanitizedEvent(parts, query) } });
        return;
      }
      if (!providerSuccess) {
        await tx.payment.update({ where: { paymentId: locked.paymentId }, data: { paymentStatus: 'failed', failureReason: parts.resultDescription || 'M-PESA did not complete this payment.' } });
        await tx.order.updateMany({ where: { orderId: locked.orderId, paymentStatus: { not: 'successful' } }, data: { paymentStatus: 'failed' } });
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'processed', processedAt: new Date(), payload: sanitizedEvent(parts, query) } });
        return;
      }
      if (!amountMatches || !receiptValid || !phoneMatches || locked.merchantRequestId !== parts.merchantRequestId || !['pending', 'reconciliation_required'].includes(locked.paymentStatus)) {
        await tx.payment.update({ where: { paymentId: locked.paymentId }, data: { paymentStatus: 'reconciliation_required', failureReason: 'Successful provider result requires manual verification of callback amount, receipt, or payment state.' } });
        await tx.order.update({ where: { orderId: locked.orderId }, data: { paymentStatus: 'reconciliation_required' } });
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'failed', payload: sanitizedEvent(parts, query) } });
        return;
      }
      const order = await tx.order.findUnique({ where: { orderId: locked.orderId }, include: { items: { orderBy: { variantId: 'asc' } } } });
      if (!order || order.orderStatus === 'cancelled' || moneyCents(order.totalAmount) !== moneyCents(locked.amount)) {
        await tx.payment.update({ where: { paymentId: locked.paymentId }, data: { paymentStatus: 'reconciliation_required', failureReason: 'Order state or amount requires manual reconciliation.' } });
        await tx.order.update({ where: { orderId: locked.orderId }, data: { paymentStatus: 'reconciliation_required' } });
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'failed', payload: sanitizedEvent(parts, query) } });
        return;
      }
      const variantIds = [...new Set(order.items.map((item) => item.variantId).filter(Boolean))].sort();
      const stocks = [];
      for (const variantId of variantIds) {
        const rows = await tx.$queryRaw`SELECT i.inventory_id, i.variant_id, i.quantity_available, i.quantity_reserved FROM inventories i WHERE i.variant_id = ${variantId}::uuid FOR UPDATE`;
        stocks.push(...rows);
      }
      const stockByVariant = new Map(stocks.map((row) => [row.variant_id, row]));
      const insufficient = order.items.some((item) => {
        const stock = stockByVariant.get(item.variantId);
        return !stock || Number(stock.quantity_available) - Number(stock.quantity_reserved) < item.quantity;
      });
      if (insufficient) {
        await tx.payment.update({ where: { paymentId: locked.paymentId }, data: { paymentStatus: 'reconciliation_required', transactionCode: parts.receipt, failureReason: 'Payment succeeded but current stock is insufficient; refund or fulfilment review is required.' } });
        await tx.order.update({ where: { orderId: locked.orderId }, data: { paymentStatus: 'reconciliation_required' } });
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'failed', payload: sanitizedEvent(parts, query) } });
        return;
      }
      for (const item of order.items) {
        const stock = stockByVariant.get(item.variantId);
        const previous = Number(stock.quantity_available);
        const next = previous - item.quantity;
        await tx.inventory.update({ where: { inventoryId: stock.inventory_id }, data: { quantityAvailable: next } });
        await tx.inventoryMovement.create({ data: { variantId: item.variantId, movementType: 'stock_sold', quantity: item.quantity, previousQuantity: previous, newQuantity: next, reason: `Verified M-PESA payment for order ${order.orderNumber}`, referenceType: 'order', referenceId: order.orderId } });
      }
      await tx.payment.update({ where: { paymentId: locked.paymentId }, data: { paymentStatus: 'successful', transactionCode: parts.receipt, paidAt: new Date(), failureReason: null } });
      await tx.order.update({ where: { orderId: order.orderId }, data: { paymentStatus: 'successful', ...(order.orderStatus === 'pending' ? { orderStatus: 'confirmed' } : {}) } });
      if (order.orderStatus === 'pending') await tx.orderStatusHistory.create({ data: { orderId: order.orderId, previousStatus: 'pending', newStatus: 'confirmed', changeReason: 'Order confirmed after verified M-PESA payment.' } });
      await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'processed', processedAt: new Date(), payload: sanitizedEvent(parts, query) } });
    }, { isolationLevel: 'Serializable' }); }
    catch {
      await prisma.$transaction(async (tx) => {
        await tx.paymentEvent.update({ where: { paymentEventId: event.paymentEventId }, data: { processingStatus: 'failed', payload: sanitizedEvent(parts, query) } });
        const current = await tx.payment.findUnique({ where: { paymentId: payment.paymentId } });
        if (current && !['successful', 'failed', 'cancelled', 'expired'].includes(current.paymentStatus)) {
          await tx.payment.update({ where: { paymentId: current.paymentId }, data: { paymentStatus: 'reconciliation_required', failureReason: 'Verified callback processing encountered an integrity conflict.' } });
          await tx.order.update({ where: { orderId: current.orderId }, data: { paymentStatus: 'reconciliation_required' } });
        }
      });
      return { accepted: true, reconciliation_required: true };
    }
    return { accepted: true };
  }

  async function reconcilePending(payment) {
    if (!payment || payment.provider !== 'daraja' || !payment.checkoutRequestId || !['pending', 'reconciliation_required'].includes(payment.paymentStatus)) return;
    const event = await prisma.paymentEvent.findFirst({ where: { paymentId: payment.paymentId, provider: 'daraja', processingStatus: 'failed' }, orderBy: { receivedAt: 'desc' } });
    const payload = event?.payload;
    if (!payload || Number(payload.callback_result_code) !== 0 || !payload.receipt || payload.amount === null || (payload.provider_query_result_code !== null && String(payload.provider_query_result_code) !== '4999')) return;
    const now = Date.now();
    if (now - (reconciliationChecks.get(payment.paymentId) ?? 0) < 10000) return;
    reconciliationChecks.set(payment.paymentId, now);
    const normalizedPhone = String(payment.phoneNumber ?? '').replace(/\D/g, '');
    await processCallback({ Body: { stkCallback: {
      CheckoutRequestID: payment.checkoutRequestId, MerchantRequestID: payment.merchantRequestId,
      ResultCode: Number(payload.callback_result_code), ResultDesc: payload.callback_result_description || 'M-PESA payment result',
      CallbackMetadata: { Item: [
        { Name: 'Amount', Value: Number(payload.amount) },
        { Name: 'MpesaReceiptNumber', Value: payload.receipt },
        ...(normalizedPhone ? [{ Name: 'PhoneNumber', Value: Number(normalizedPhone) }] : []),
      ] },
    } } });
  }

  return {
    methods: (_req, res) => res.json({ success: true, data: { methods: daraja.isConfigured() ? [{ code: 'mpesa', name: 'M-PESA', description: 'Receive a secure STK Push on your phone.', is_active: true }] : [] } }),
    initiate: async (req, res) => {
      const result = await initiate(req.customer.customerId, req.body);
      res.status(202).json({ success: true, data: { payment: paymentDto(result.payment), order: orderDto(result.order), instructions: result.message } });
    },
    callback: async (req, res) => {
      try { const parts = callbackParts(req.body); const outcome = await processCallback(req.body); if (outcome?.duplicate || outcome?.ignored || outcome?.reconciliation_required) req.log?.warn({ event: 'payment.callback.anomaly', outcome: outcome.duplicate ? 'duplicate' : outcome.ignored ? 'ignored' : 'reconciliation_required', request_id: req.id }, 'M-PESA callback requires attention'); if (parts) { const payment = await prisma.payment.findUnique({ where: { checkoutRequestId: parts.checkoutRequestId }, include: { order: true } }); if (payment?.paymentStatus === 'successful') void notifications?.enqueue({ customerId: payment.order.customerId, event: 'payment_successful', key: `payment:${payment.paymentId}:successful`, data: { subject: `Payment received for ${payment.order.orderNumber}`, orderNumber: payment.order.orderNumber, total: amountText(payment.amount), message: 'Your payment was verified successfully.' } }); } }
      catch (error) { req.log?.error({ event: 'payment.callback.processing_error', code: error?.code || 'CALLBACK_ERROR', request_id: req.id }, 'Daraja callback processing deferred'); }
      res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
    },
    orderPayment: async (req, res) => {
      let order = await findOwnedOrder(req.customer.customerId, req.params.orderId);
      let payment = await findLatestDaraja(order.orderId);
      await reconcilePending(payment);
      payment = payment ? await prisma.payment.findUnique({ where: { paymentId: payment.paymentId } }) : null;
      order = await findOwnedOrder(req.customer.customerId, req.params.orderId);
      res.json({ success: true, data: { order: orderDto(order), payment: paymentDto(payment) } });
    },
    paymentStatus: async (req, res) => {
      const paymentId = uuid.safeParse(req.params.paymentId);
      if (!paymentId.success) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment was not found in your account.');
      const payment = await prisma.payment.findFirst({ where: { paymentId: paymentId.data, order: { customerId: req.customer.customerId } }, include: { order: true } });
      if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment was not found in your account.');
      await reconcilePending(payment);
      const currentPayment = await prisma.payment.findUnique({ where: { paymentId: payment.paymentId } });
      const currentOrder = await prisma.order.findUnique({ where: { orderId: payment.orderId }, include: { payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { paymentMethod: true } } } });
      res.json({ success: true, data: { payment: paymentDto(currentPayment), order: orderDto(currentOrder) } });
    },
  };
}
