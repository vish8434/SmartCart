const METHODS = ['card', 'upi', 'wallet', 'cash'];
const WALLETS = ['paytm', 'phonepe', 'amazonpay', 'mobikwik'];

function luhn(digits) {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

function cardBrand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return 'Card';
}

function validateCard(d = {}) {
  const number = String(d.number || '').replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(number) || !luhn(number)) return { error: 'Enter a valid card number' };
  if (!String(d.name || '').trim()) return { error: 'Enter the name on the card' };
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(String(d.expiry || '').trim());
  if (!match) return { error: 'Enter expiry as MM/YY' };
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return { error: 'Enter a valid expiry month' };
  const now = new Date();
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    return { error: 'This card has expired' };
  }
  const brand = cardBrand(number);
  const cvvLength = brand === 'Amex' ? 4 : 3;
  if (!new RegExp(`^\\d{${cvvLength}}$`).test(String(d.cvv || ''))) return { error: 'Enter a valid CVV' };
  // Only the brand and last 4 digits are kept; the full number and CVV are never stored.
  return { summary: { card_brand: brand, card_last4: number.slice(-4) } };
}

function validateUpi(d = {}) {
  const upiId = String(d.upi_id || '').trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,256}@[a-z][a-z0-9]{1,63}$/.test(upiId)) return { error: 'Enter a valid UPI ID (e.g. name@okbank)' };
  return { summary: { upi_id: upiId } };
}

function validateWallet(d = {}) {
  const wallet = String(d.wallet || '').toLowerCase();
  if (!WALLETS.includes(wallet)) return { error: 'Choose a wallet' };
  if (!/^[6-9]\d{9}$/.test(String(d.wallet_phone || '').trim())) {
    return { error: 'Enter the 10-digit mobile number linked to your wallet' };
  }
  return { summary: { wallet, wallet_phone: `XXXXXX${String(d.wallet_phone).trim().slice(-4)}` } };
}

// Returns { error } or { summary, paid }. `paid` is false for cash, which is collected later.
function validatePayment(method, details) {
  if (!METHODS.includes(method)) return { error: 'Choose a valid payment method' };
  if (method === 'cash') return { summary: {}, paid: false };
  const result = { card: validateCard, upi: validateUpi, wallet: validateWallet }[method](details);
  return result.error ? result : { ...result, paid: true };
}

module.exports = { validatePayment, METHODS, WALLETS };
