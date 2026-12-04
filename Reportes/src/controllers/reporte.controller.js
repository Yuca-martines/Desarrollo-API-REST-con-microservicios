const ReporteService = require('../services/reporte.service');

const reporteService = new ReporteService();

class ReporteController {
  async generarPersonasPdf(req, res, next) {
    try {
      const { buffer, filename } = await reporteService.generarReportePersonas({
        solicitanteCorreo: req.usuario.correo,
        authorizationHeader: req.authorizationHeader,
      });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length);

      return res.status(200).send(buffer);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new ReporteController();
