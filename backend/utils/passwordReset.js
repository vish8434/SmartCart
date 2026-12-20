const crypto = require('node:crypto');

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Returns the raw token (emailed to the user) plus the hash and expiry that get
// stored server-side. Only the hash is ever persisted, so a leaked users.json
// does not expose usable reset tokens.
function createResetToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    tokenHash: hashResetToken(token),
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
  };
}

module.exports = { createResetToken, hashResetToken, RESET_TOKEN_TTL_MS };
