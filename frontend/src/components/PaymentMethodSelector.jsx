import React, { useMemo } from 'react';
import {
  Box,
  Typography,
  RadioGroup,
  FormControlLabel,
  Radio,
  TextField,
  MenuItem,
  Alert,
  Paper,
  InputAdornment,
} from '@mui/material';
import CreditCardIcon from '@mui/icons-material/CreditCard';

export const WALLETS = [
  { value: 'paytm', label: 'Paytm' },
  { value: 'phonepe', label: 'PhonePe' },
  { value: 'amazonpay', label: 'Amazon Pay' },
  { value: 'mobikwik', label: 'MobiKwik' },
];

export const EMPTY_PAYMENT = {
  number: '',
  name: '',
  expiry: '',
  cvv: '',
  upi_id: '',
  wallet: 'paytm',
  wallet_phone: '',
};

const digitsOnly = (v) => v.replace(/\D/g, '');

export function cardBrand(digits) {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(60|65|81|82|508)/.test(digits)) return 'RuPay';
  return 'Card';
}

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

// Returns { field: message } for the selected method; empty when the details are valid.
export function validatePaymentDetails(method, d) {
  const errors = {};
  if (method === 'card') {
    const number = digitsOnly(d.number);
    if (number.length < 13 || !luhn(number)) errors.number = 'Enter a valid card number';
    if (!d.name.trim()) errors.name = 'Enter the name on the card';
    const m = /^(\d{2})\/(\d{2})$/.exec(d.expiry);
    const now = new Date();
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) errors.expiry = 'Use MM/YY';
    else if (2000 + Number(m[2]) < now.getFullYear() || (2000 + Number(m[2]) === now.getFullYear() && Number(m[1]) < now.getMonth() + 1)) {
      errors.expiry = 'Card has expired';
    }
    const cvvLen = cardBrand(number) === 'Amex' ? 4 : 3;
    if (d.cvv.length !== cvvLen) errors.cvv = `${cvvLen} digits`;
  } else if (method === 'upi') {
    if (!/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(d.upi_id.trim())) {
      errors.upi_id = 'Enter a valid UPI ID (e.g. name@okbank)';
    }
  } else if (method === 'wallet') {
    if (!/^[6-9]\d{9}$/.test(d.wallet_phone)) errors.wallet_phone = 'Enter a valid 10-digit mobile number';
  }
  return errors;
}

export default function PaymentMethodSelector({ method, onMethodChange, details, onDetailsChange, showErrors }) {
  const errors = useMemo(() => validatePaymentDetails(method, details), [method, details]);
  const set = (field, value) => onDetailsChange({ ...details, [field]: value });
  const err = (field) => (showErrors && errors[field] ? errors[field] : undefined);

  const cardDigits = digitsOnly(details.number);
  const brand = cardBrand(cardDigits);
  const maxDigits = brand === 'Amex' ? 15 : 16;

  const formatNumber = (v) => {
    const d = digitsOnly(v).slice(0, maxDigits);
    return brand === 'Amex'
      ? [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ')
      : d.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (v) => {
    const d = digitsOnly(v).slice(0, 4);
    return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  return (
    <Box>
      <RadioGroup value={method} onChange={(e) => onMethodChange(e.target.value)}>
        <FormControlLabel value="card" control={<Radio />} label="Credit / Debit Card" />
        <FormControlLabel value="upi" control={<Radio />} label="UPI" />
        <FormControlLabel value="wallet" control={<Radio />} label="Wallet" />
        <FormControlLabel value="cash" control={<Radio />} label="Cash on Pickup" />
      </RadioGroup>

      <Paper variant="outlined" sx={{ p: 2, mt: 1.5, bgcolor: '#f8fafc' }}>
        {method === 'card' && (
          <Box display="grid" gap={2} gridTemplateColumns="1fr 1fr">
            <TextField
              sx={{ gridColumn: '1 / -1' }}
              label="Card Number"
              value={details.number}
              onChange={(e) => set('number', formatNumber(e.target.value))}
              error={!!err('number')}
              helperText={err('number')}
              inputProps={{ inputMode: 'numeric', autoComplete: 'cc-number' }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <CreditCardIcon />
                  </InputAdornment>
                ),
                endAdornment: cardDigits ? <InputAdornment position="end">{brand}</InputAdornment> : null,
              }}
            />
            <TextField
              sx={{ gridColumn: '1 / -1' }}
              label="Name on Card"
              value={details.name}
              onChange={(e) => set('name', e.target.value)}
              error={!!err('name')}
              helperText={err('name')}
              inputProps={{ autoComplete: 'cc-name' }}
            />
            <TextField
              label="Expiry (MM/YY)"
              value={details.expiry}
              onChange={(e) => set('expiry', formatExpiry(e.target.value))}
              error={!!err('expiry')}
              helperText={err('expiry')}
              inputProps={{ inputMode: 'numeric', autoComplete: 'cc-exp' }}
            />
            <TextField
              label="CVV"
              type="password"
              value={details.cvv}
              onChange={(e) => set('cvv', digitsOnly(e.target.value).slice(0, brand === 'Amex' ? 4 : 3))}
              error={!!err('cvv')}
              helperText={err('cvv')}
              inputProps={{ inputMode: 'numeric', autoComplete: 'cc-csc' }}
            />
          </Box>
        )}

        {method === 'upi' && (
          <TextField
            fullWidth
            label="UPI ID"
            placeholder="name@okbank"
            value={details.upi_id}
            onChange={(e) => set('upi_id', e.target.value)}
            error={!!err('upi_id')}
            helperText={err('upi_id') || 'You will approve the request in your UPI app'}
          />
        )}

        {method === 'wallet' && (
          <Box display="grid" gap={2} gridTemplateColumns="1fr 1fr">
            <TextField select label="Wallet" value={details.wallet} onChange={(e) => set('wallet', e.target.value)}>
              {WALLETS.map((w) => (
                <MenuItem key={w.value} value={w.value}>
                  {w.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Linked Mobile Number"
              value={details.wallet_phone}
              onChange={(e) => set('wallet_phone', digitsOnly(e.target.value).slice(0, 10))}
              error={!!err('wallet_phone')}
              helperText={err('wallet_phone')}
              inputProps={{ inputMode: 'numeric' }}
            />
          </Box>
        )}

        {method === 'cash' && (
          <Alert severity="info" icon={false}>
            <Typography variant="body2">
              Pay in cash when you pick up or receive your order. Your order is confirmed now and the payment is
              marked as received after delivery.
            </Typography>
          </Alert>
        )}
      </Paper>
    </Box>
  );
}
