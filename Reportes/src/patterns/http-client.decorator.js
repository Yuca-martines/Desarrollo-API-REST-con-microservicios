const Logger = require('../utils/logger');
const {
  BadGatewayError,
  ServiceUnavailableError,
  UnauthorizedError,
} = require('../errors/app-error');

/**
 * Cliente HTTP base usando fetch con timeout configurable.
 */
class FetchHttpClient {
  async getJson(url, { headers = {}, timeoutMs = 75000 } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...headers,
        },
        signal: controller.signal,
      });

      let body = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        body = await response.json();
      } else {
        const text = await response.text();
        try {
          body = JSON.parse(text);
        } catch (_) {
          body = { raw: text };
        }
      }

      return {
        ok: response.ok,
        status: response.status,
        body,
      };
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new ServiceUnavailableError(
          'Tiempo de espera agotado al consultar el microservicio de gestión de personal'
        );
      }
      throw new ServiceUnavailableError(
        'No fue posible conectar con el microservicio de gestión de personal'
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Patrón Decorator: envuelve al cliente HTTP para agregar reintentos ante fallos transitorios
 * (como cold starts en Render) y registro de tiempos de respuesta.
 */
class ResilientHttpClientDecorator {
  #innerClient;
  #retries;
  #timeoutMs;
  #logger;

  constructor(
    innerClient = new FetchHttpClient(),
    { retries = 2, timeoutMs = 75000, logger = Logger.getInstance() } = {}
  ) {
    this.#innerClient = innerClient;
    this.#retries = Math.max(0, Number(retries) || 0);
    this.#timeoutMs = timeoutMs;
    this.#logger = logger;
  }

  async getJson(url, { headers = {} } = {}) {
    const startedAt = Date.now();
    let lastError = null;

    for (let attempt = 0; attempt <= this.#retries; attempt += 1) {
      try {
        const res = await this.#innerClient.getJson(url, {
          headers,
          timeoutMs: this.#timeoutMs,
        });

        const elapsedMs = Date.now() - startedAt;

        if (res.status === 401) {
          throw new UnauthorizedError(
            res.body?.error || 'Sesión rechazada por el microservicio de gestión de personal'
          );
        }

        if (res.status >= 500) {
          lastError = new BadGatewayError(
            `El servicio de gestión de personal respondió con estado ${res.status}`
          );
          if (attempt < this.#retries) {
            this.#logger.warn('Reintentando llamada HTTP tras respuesta 5xx', {
              url,
              attempt: attempt + 1,
              status: res.status,
            });
            await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
            continue;
          }
          throw lastError;
        }

        if (!res.ok) {
          throw new BadGatewayError(
            res.body?.error ||
              `Error inesperado del servicio de gestión de personal (HTTP ${res.status})`
          );
        }

        this.#logger.info('Consulta entre servicios completada', {
          url,
          status: res.status,
          durationMs: elapsedMs,
          attempts: attempt + 1,
        });

        return res.body;
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          throw error;
        }
        lastError = error;
        if (attempt < this.#retries && error instanceof ServiceUnavailableError) {
          this.#logger.warn('Reintentando llamada HTTP tras fallo de red/timeout', {
            url,
            attempt: attempt + 1,
            reason: error.message,
          });
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        throw lastError;
      }
    }

    throw lastError || new ServiceUnavailableError();
  }
}

module.exports = {
  FetchHttpClient,
  ResilientHttpClientDecorator,
};
