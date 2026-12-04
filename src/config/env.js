const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const localEnvPath = path.resolve(__dirname, '../../.env');
const rootEnvPath = path.resolve(__dirname, '../../../.env');

if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
}
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}

function parseCorsOrigins(rawOrigin) {
  if (!rawOrigin || rawOrigin.trim() === '*') {
    return '*';
  }
  return rawOrigin
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const port = getPositiveInt(process.env.PORT || process.env.SERVER_PORT, 3001);
const baseUrl = (process.env.BASE_URL || `http://localhost:${port}`).replace(/\/+$/, '');

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  baseUrl,
  dbConnectionString: process.env.DB_SUPABASE || process.env.DATABASE_URL || '',
  dbSsl: process.env.DB_SSL !== 'false',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  appRedirectUrl:
    process.env.APP_REDIRECT_URL || `${baseUrl}/api/auth/oauth/resultado`,
  emailjs: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl:
      process.env.GOOGLE_CALLBACK_URL || `${baseUrl}/api/auth/google/callback`,
  },
  facebook: {
    clientId: process.env.FACEBOOK_CLIENT_ID || '',
    clientSecret: process.env.FACEBOOK_CLIENT_SECRET || '',
    callbackUrl:
      process.env.FACEBOOK_CALLBACK_URL || `${baseUrl}/api/auth/facebook/callback`,
  },
  ttl: {
    verificationCodeMinutes: Math.min(
      getPositiveInt(process.env.VERIFICATION_CODE_TTL_MINUTES, 15),
      15
    ),
    verificationLinkHours: Math.min(
      getPositiveInt(process.env.VERIFICATION_LINK_TTL_HOURS, 24),
      24
    ),
    oauthCodeMinutes: Math.min(
      getPositiveInt(process.env.OAUTH_CODE_TTL_MINUTES, 5),
      5
    ),
    oauthStateMinutes: getPositiveInt(process.env.OAUTH_STATE_TTL_MINUTES, 10),
  },
};

module.exports = env;
