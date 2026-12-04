const env = require('../config/env');
const {
  FetchHttpClient,
  ResilientHttpClientDecorator,
} = require('./http-client.decorator');
const ReporteDataAdapter = require('./reporte-data.adapter');
const ReportGeneratorFactory = require('./report-generator.factory');

/**
 * Patrón Facade: coordina la consulta a Gestión de Personal por HTTP/HTTPS,
 * adapta los datos al dominio de reportes y genera el archivo PDF en memoria.
 */
class ReporteFacade {
  #httpClient;

  constructor({ httpClient } = {}) {
    this.#httpClient =
      httpClient ||
      new ResilientHttpClientDecorator(new FetchHttpClient(), {
        retries: env.requestRetries,
        timeoutMs: env.requestTimeoutMs,
      });
  }

  #buildFilename(date) {
    const formattedDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
    }).format(date);
    return `reporte_personas_${formattedDate}.pdf`;
  }

  async generarReporte({ solicitanteCorreo, authorizationHeader, formato = 'pdf' }) {
    const endpoint = `${env.gestionServiceUrl}/api/usuarios/completo`;
    const payload = await this.#httpClient.getJson(endpoint, {
      headers: {
        Authorization: authorizationHeader,
      },
    });

    const personas = ReporteDataAdapter.toPersonasReporte(payload);
    const fechaGeneracion = new Date();
    const generator = ReportGeneratorFactory.createGenerator(formato);
    const buffer = await generator.generate({
      personas,
      solicitanteCorreo,
      fechaGeneracion,
    });

    return {
      buffer,
      filename: this.#buildFilename(fechaGeneracion),
      totalPersonas: personas.length,
    };
  }
}

module.exports = ReporteFacade;
