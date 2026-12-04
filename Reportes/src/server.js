const app = require('./app');
const env = require('./config/env');
const Logger = require('./utils/logger');

const logger = Logger.getInstance();

if (!env.jwtSecret) {
  logger.warn('JWT_SECRET no está definido en variables de entorno');
}

const server = app.listen(env.port, () => {
  logger.info('Microservicio de reportes iniciado', {
    port: env.port,
    gestionServiceUrl: env.gestionServiceUrl,
    nodeEnv: env.nodeEnv,
  });
});

function shutdown(signal) {
  logger.info('Cerrando servidor de reportes...', { signal });
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
