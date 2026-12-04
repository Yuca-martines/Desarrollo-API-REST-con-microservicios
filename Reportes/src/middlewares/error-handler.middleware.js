const { AppError, NotFoundError } = require('../errors/app-error');
const Logger = require('../utils/logger');

const logger = Logger.getInstance();

function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, {
        path: req.originalUrl,
        method: req.method,
        statusCode: err.statusCode,
      });
    }
    return res.status(err.statusCode).json({
      error: err.message,
      detalles: err.detalles,
    });
  }

  logger.error('Error interno no previsto en reportes', {
    path: req.originalUrl,
    method: req.method,
    name: err?.name,
    message: err?.message,
    stack: err?.stack,
  });

  return res.status(500).json({
    error: 'Error interno al generar el reporte',
    detalles: [],
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
