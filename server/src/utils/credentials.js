// PIN/password + phone rules shared by the auth and admin-user routes.

// Same digit repeated (111111) or a straight run up or down (123456, 654321).
function isWeakPin(pin) {
  const d = pin.split('').map(Number);
  const steps = d.slice(1).map((n, i) => n - d[i]);
  return steps.every((s) => s === 0) || steps.every((s) => s === 1) || steps.every((s) => s === -1);
}

// Everyone may use a 6-digit PIN or a password of at least 8 characters.
// Admins may also use a 4-digit PIN because they also carry phone sign-in.
// A PIN is stored exactly like a password.
export function passwordRuleError(role, password) {
  const pw = String(password || '');
  if (/^\d{6}$/.test(pw)) {
    return isWeakPin(pw)
      ? 'That PIN is too easy to guess — avoid the same digit repeated or a run like 123456'
      : null;
  }
  if (pw.length >= 8) return null;
  if (role === 'admin') {
    if (/^\d{4}$/.test(pw)) return null;
    return 'Password must be a 4-digit PIN, a 6-digit PIN, or at least 8 characters';
  }
  return 'Use a 6-digit PIN, or a password of at least 8 characters';
}

// Canonical form of a phone number: its last 10 digits, so "+91 98765-43210"
// and "9876543210" compare equal. Anything with fewer than 10 digits has no
// canonical form and never matches.
export function phoneKey(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : null;
}
