// TEMPORARY: sends mail via SMTP when configured, otherwise logs the link to the
// console so the reset flow is still usable in local development without a mail
// provider. Configure SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM to send real emails.
let transporter;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    // Lazy require so projects that never configure SMTP don't need nodemailer at boot.
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

async function sendPasswordResetEmail(to, resetUrl) {
  const mailer = getTransporter();
  if (!mailer) {
    console.log(`[email] SMTP not configured - password reset link for ${to}: ${resetUrl}`);
    return;
  }

  await mailer.sendMail({
    from: process.env.SMTP_FROM || 'Smart Cart <no-reply@smartcart.local>',
    to,
    subject: 'Reset your Smart Cart password',
    html: `
      <p>We received a request to reset your Smart Cart password.</p>
      <p><a href="${resetUrl}">Click here to reset your password</a>. This link expires in 30 minutes.</p>
      <p>If you didn't request this, you can safely ignore this email.</p>
    `,
  });
}

module.exports = { sendPasswordResetEmail };
