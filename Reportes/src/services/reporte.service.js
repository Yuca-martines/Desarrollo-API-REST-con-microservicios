const ReporteFacade = require('../patterns/reporte.facade');

class ReporteService {
  #reporteFacade;

  constructor({ reporteFacade = new ReporteFacade() } = {}) {
    this.#reporteFacade = reporteFacade;
  }

  async generarReportePersonas({ solicitanteCorreo, authorizationHeader }) {
    return this.#reporteFacade.generarReporte({
      solicitanteCorreo,
      authorizationHeader,
      formato: 'pdf',
    });
  }
}

module.exports = ReporteService;
