// Mirrors the server's PIN/password rule (server/src/utils/credentials.js) so
// most mistakes show before saving; the server still has the final say.
// Everyone may use a 6-digit PIN or a password of at least 8 characters;
// admins may also use a 4-digit PIN.

// Same digit repeated (111111) or a straight run up or down (123456, 654321).
function isWeakPin(pin) {
  const d = pin.split('').map(Number);
  const steps = d.slice(1).map((n, i) => n - d[i]);
  return steps.every((s) => s === 0) || steps.every((s) => s === 1) || steps.every((s) => s === -1);
}

// Returns an error message, or '' when the value can be set.
export function passwordRuleError(role, password) {
  const pw = String(password || '');
  if (/^\d{6}$/.test(pw)) {
    return isWeakPin(pw)
      ? 'That PIN is too easy to guess — avoid the same digit repeated or a run like 123456'
      : '';
  }
  if (pw.length >= 8) return '';
  if (role === 'admin') {
    return /^\d{4}$/.test(pw) ? '' : 'Password must be a 4-digit PIN, a 6-digit PIN, or at least 8 characters';
  }
  return 'Use a 6-digit PIN, or a password of at least 8 characters';
}

export function credentialHint(role) {
  return role === 'admin'
    ? 'A 4- or 6-digit PIN, or a password of at least 8 characters.'
    : 'A 6-digit PIN, or a password of at least 8 characters.';
}
