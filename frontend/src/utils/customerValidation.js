export function validateEmail(value) {
  const email = String(value ?? '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'Enter a valid email address.';
}

export function validateKenyanPhone(value) {
  const phone = String(value ?? '').trim();
  const normalized = phone.replace(/[\s()-]/g, '');
  return /^(?:\+?254|0)?[17]\d{8}$/.test(normalized) ? '' : 'Enter a valid Kenyan phone number, such as 0712 345 678.';
}

export function validatePassword(value) {
  const password = String(value ?? '');
  if (password.length < 12) return 'Use at least 12 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number.';
  return '';
}

export function validateRequired(value, label) {
  return String(value ?? '').trim() ? '' : `${label} is required.`;
}
