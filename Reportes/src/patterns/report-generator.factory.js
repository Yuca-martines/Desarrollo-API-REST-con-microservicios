const PdfKitReportGenerator = require('./pdf-report.generator');
const { ValidationError } = require('../errors/app-error');

/**
 * Patrón Factory Method: crea el generador de reportes acorde al formato solicitado.
 */
class ReportGeneratorFactory {
  static createGenerator(formato = 'pdf') {
    switch (String(formato).toLowerCase()) {
      case 'pdf':
        return new PdfKitReportGenerator();
      default:
        throw new ValidationError(`Formato de reporte no soportado: ${formato}`);
    }
  }
}

module.exports = ReportGeneratorFactory;
