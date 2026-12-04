const { AppError, NotFoundError } = require('../errors/app-error');
const Logger = require('../utils/logger');

const logger = Logger.getInstance();

function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'El cuerpo de la petición no es un JSON válido',
      detalles: [],
    });
  }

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

  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'Ya existe un registro con los mismos datos únicos',
      detalles: [],
    });
  }

  if (err?.code === '23503' || err?.code === '22P02' || err?.code === '23514') {
    return res.status(400).json({
      error: 'Referencia o formato de dato inválido',
      detalles: [],
    });
  }

  logger.error('Error interno no previsto', {
    path: req.originalUrl,
    method: req.method,
    name: err?.name,
    message: err?.message,
    stack: err?.stack,
  });

  return res.status(500).json({
    error: 'Error interno del servidor',
    detalles: [],
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
