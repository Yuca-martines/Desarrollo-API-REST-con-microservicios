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

const port = getPositiveInt(process.env.PORT || process.env.SERVER_PORT, 3002);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  jwtSecret: process.env.JWT_SECRET || '',
  gestionServiceUrl: (process.env.GESTION_SERVICE_URL || 'http://localhost:3000').replace(
    /\/+$/,
    ''
  ),
  requestTimeoutMs: getPositiveInt(process.env.REQUEST_TIMEOUT_MS, 75000),
  requestRetries: Number.parseInt(process.env.REQUEST_RETRIES ?? '2', 10) || 0,
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
};

module.exports = env;
