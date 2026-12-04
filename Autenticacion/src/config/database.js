const { Pool } = require('pg');
const env = require('./env');

/**
 * Patrón Singleton para el pool de conexiones PostgreSQL.
 * Garantiza una única instancia compartida del Pool en todo el microservicio.
 */
class DatabasePool {
  static #instance = null;
  #pool;

  constructor() {
    if (DatabasePool.#instance) {
      return DatabasePool.#instance;
    }

    if (!env.dbConnectionString) {
      throw new Error('Falta la variable de entorno DB_SUPABASE');
    }

    const parsed = new URL(env.dbConnectionString);
    this.#pool = new Pool({
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, '') || 'postgres',
      ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
    });

    DatabasePool.#instance = this;
  }

  static getInstance() {
    if (!DatabasePool.#instance) {
      DatabasePool.#instance = new DatabasePool();
    }
    return DatabasePool.#instance;
  }

  async query(text, params = []) {
    return this.#pool.query(text, params);
  }

  async withTransaction(callback) {
    const client = await this.#pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async close() {
    await this.#pool.end();
    DatabasePool.#instance = null;
  }
}

module.exports = DatabasePool;
