const app = require('./app');
const env = require('./config/env');
const DatabasePool = require('./config/database');
const Logger = require('./utils/logger');

const logger = Logger.getInstance();

if (!env.jwtSecret) {
  logger.warn('JWT_SECRET no está definido en variables de entorno');
}

const server = app.listen(env.port, () => {
  logger.info('Microservicio de gestión de personal iniciado', {
    port: env.port,
    nodeEnv: env.nodeEnv,
  });
});

async function shutdown(signal) {
  logger.info('Cerrando servidor...', { signal });
  server.close(async () => {
    try {
      await DatabasePool.getInstance().close();
    } catch (error) {
      logger.error('Error cerrando pool de base de datos', { message: error.message });
    }
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
