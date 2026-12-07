const crypto = require('crypto');

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

const ALPHANUMERIC_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function generateAlphanumericCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ALPHANUMERIC_CHARS[crypto.randomInt(0, ALPHANUMERIC_CHARS.length)];
  }
  return code;
}

function generateNumericCode(digits = 6) {
  const max = 10 ** digits;
  const num = crypto.randomInt(0, max);
  return String(num).padStart(digits, '0');
}

function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

function safeCompareHex(hashA, hashB) {
  if (!hashA || !hashB) return false;
  const bufA = Buffer.from(String(hashA), 'utf8');
  const bufB = Buffer.from(String(hashB), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = {
  sha256Hex,
  generateAlphanumericCode,
  generateNumericCode,
  generateRandomToken,
  safeCompareHex,
};
