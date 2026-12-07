const Logger = require('../utils/logger');

const logger = Logger.getInstance();

/**
 * Protege los endpoints de OAuth frente a peticiones HEAD, prefetch o caché,
 * y registra metadatos útiles (sin secretos) para diagnóstico en producción.
 */
function oauthGuardMiddleware(req, res, next) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');

  const purpose = String(req.headers.purpose || '').toLowerCase();
  const secPurpose = String(req.headers['sec-purpose'] || '').toLowerCase();
  const xMoz = String(req.headers['x-moz'] || '').toLowerCase();
  const isPrefetch =
    purpose === 'prefetch' || secPurpose.includes('prefetch') || xMoz === 'prefetch';

  logger.info('Petición OAuth recibida', {
    method: req.method,
    path: req.path,
    hasCode: Boolean(req.query?.code),
    hasState: Boolean(req.query?.state),
    isPrefetch,
    secFetchMode: req.headers['sec-fetch-mode'] || null,
    secFetchDest: req.headers['sec-fetch-dest'] || null,
    userAgent: req.headers['user-agent'] || null,
  });

  if (req.method === 'HEAD' || isPrefetch) {
    return res.status(204).end();
  }

  return next();
}

module.exports = oauthGuardMiddleware;
