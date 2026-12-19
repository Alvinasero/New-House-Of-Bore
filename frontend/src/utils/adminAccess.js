const allRoles = new Set(['super_admin', 'super_administrator', 'administrator', 'admin']);
const recognizedRoles = new Set(['super_admin', 'super_administrator', 'administrator', 'admin', 'product_manager', 'inventory_manager', 'order_manager', 'customer_support']);
const roleMap = {
  dashboard: '*', products: ['super_admin', 'super_administrator', 'administrator', 'admin', 'product_manager'],
  categories: ['super_admin', 'super_administrator', 'administrator', 'admin', 'product_manager'],
  inventory: ['super_admin', 'super_administrator', 'administrator', 'admin', 'inventory_manager'],
  orders: ['super_admin', 'super_administrator', 'administrator', 'admin', 'order_manager', 'customer_support'],
  payments: ['super_admin', 'super_administrator', 'administrator', 'admin', 'order_manager'],
  deliveries: ['super_admin', 'super_administrator', 'administrator', 'admin', 'order_manager', 'customer_support'],
  customers: ['super_admin', 'super_administrator', 'administrator', 'admin', 'customer_support'],
  promotions: ['super_admin', 'super_administrator', 'administrator', 'admin'],
  settings: ['super_admin', 'super_administrator', 'administrator', 'admin'],
  reports: ['super_admin', 'super_administrator', 'administrator', 'admin'],
  notifications: '*', activity: ['super_admin', 'super_administrator', 'administrator', 'admin'],
};
const normalizedRole = (admin) => String(admin?.role ?? '').trim().toLowerCase().replace(/[ -]+/g, '_');
export function hasAdminSession(admin) {
  return Boolean(admin?.admin_id && recognizedRoles.has(normalizedRole(admin)) && ['active', 'enabled'].includes(String(admin.account_status ?? 'active').toLowerCase()));
}
export function canAccessAdminModule(admin, module) {
  if (!hasAdminSession(admin)) return false;
  const permissions = Array.isArray(admin.permissions) ? admin.permissions : [];
  if (permissions.includes('*') || permissions.includes(`admin.${module}.*`) || permissions.includes(`${module}.*`) || permissions.includes(`${module}.read`)) return true;
  const rule = roleMap[module]; const role = normalizedRole(admin);
  if (rule === '*') return true;
  if (allRoles.has(role)) return true;
  return Array.isArray(rule) && rule.includes(role);
}
