const aliases = {
  created: 'pending', unpaid: 'pending', awaiting_payment: 'pending', initiated: 'pending',
  in_progress: 'processing', processing: 'processing',
  success: 'successful', succeeded: 'successful', paid: 'successful', completed: 'successful',
  failure: 'failed', error: 'failed',
  canceled: 'cancelled',
  timeout: 'timed_out', expired: 'timed_out',
  partial_refund: 'partially_refunded', partially_refunded: 'partially_refunded',
};

export function normalizePaymentStatus(value) {
  const key = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (['pending', 'processing', 'successful', 'failed', 'cancelled', 'refunded', 'partially_refunded', 'timed_out', 'reconciliation_required'].includes(key)) return key;
  return aliases[key] || 'unknown';
}

export const isPaymentSuccessful = (value) => normalizePaymentStatus(value) === 'successful';

export function paymentProviderCode(value) {
  const code = String(value ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (code.includes('mpesa') || code === 'm_pesa') return 'mpesa';
  if (code.includes('daraja')) return 'mpesa';
  if (code.includes('flutterwave') || code === 'card' || code === 'cards') return 'flutterwave';
  if (code.includes('paypal')) return 'paypal';
  return code;
}

export const paymentStatusLabel = (value) => ({
  pending: 'Pending', processing: 'Processing', successful: 'Successful', failed: 'Failed',
  cancelled: 'Cancelled', refunded: 'Refunded', partially_refunded: 'Partially refunded',
  timed_out: 'Timed out', reconciliation_required: 'Under payment review', unknown: 'Status unavailable',
}[normalizePaymentStatus(value)]);
