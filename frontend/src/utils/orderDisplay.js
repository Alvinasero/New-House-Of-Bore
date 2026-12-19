export const orderCurrency = new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', currencyDisplay: 'code', maximumFractionDigits: 0 });
export const orderDate = (value, options = { dateStyle: 'medium' }) => {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en-KE', options).format(date) : 'Date unavailable';
};
export const orderStatus = (order) => order?.order_status ?? order?.status ?? 'Status unavailable';
export const paymentStatus = (order) => order?.payment_status ?? order?.payment?.payment_status ?? 'Status unavailable';
export const deliveryOf = (order) => order?.delivery ?? order?.deliveries?.[0] ?? null;
export const deliveryStatus = (order) => deliveryOf(order)?.delivery_status ?? deliveryOf(order)?.status ?? order?.delivery_status ?? 'Updates unavailable';
export const orderItems = (order) => order?.order_items ?? order?.items ?? [];
export const orderTotal = (order) => Number.isFinite(Number(order?.total_amount)) ? orderCurrency.format(Number(order.total_amount)) : 'Amount unavailable';
export const itemImage = (item) => item?.image_url ?? item?.primary_image_url ?? item?.product_image_url ?? item?.product_image ?? item?.image ?? '';
export const itemName = (item) => item?.product_name ?? item?.name ?? 'Order item';
export const itemLineTotal = (item) => item?.line_total ?? item?.subtotal ?? item?.total_price;
