const PDFDocument = require('pdfkit');

/**
 * Generador de reportes PDF en memoria utilizando el paquete npm `pdfkit`.
 */
class PdfKitReportGenerator {
  #formatFechaHora(date) {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'long',
      timeStyle: 'medium',
      hour12: false,
      timeZone: 'America/Bogota',
    }).format(date);
  }

  #estimatePersonBlockHeight(doc, persona, contentWidth) {
    let height = 16; // top padding + title line
    height += 18; // nombre completo
    height += 18; // fecha, edad, ciudad
    height += 16; // título teléfonos

    const telefonos = persona.telefonos;
    if (telefonos.length === 0) {
      height += 15;
    } else {
      for (const tel of telefonos) {
        const line = `• ${tel.numero} (${tel.tipo}) — ${tel.activo ? 'Activo' : 'Inactivo'}`;
        height += doc.heightOfString(line, { width: contentWidth - 18 }) + 3;
      }
    }

    height += 18; // título perfiles sociales
    const perfiles = persona.perfilesSociales;
    if (perfiles.length === 0) {
      height += 15;
    } else {
      for (const perfil of perfiles) {
        const line = `• ${perfil.redSocial}: ${perfil.urlPerfil}`;
        height += doc.heightOfString(line, { width: contentWidth - 18 }) + 3;
      }
    }

    height += 18; // bottom padding + separator
    return height;
  }

  #drawHeader(doc, { fechaGeneracion, solicitanteCorreo, totalPersonas }, contentWidth) {
    const startX = doc.page.margins.left;
    const startY = doc.page.margins.top;

    doc
      .save()
      .roundedRect(startX, startY, contentWidth, 78, 6)
      .fill('#0f172a')
      .restore();

    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(17)
      .text('Reporte de Personal Registrado', startX + 16, startY + 14, {
        width: contentWidth - 32,
      });

    doc
      .fillColor('#cbd5e1')
      .font('Helvetica')
      .fontSize(9.5)
      .text(
        `Fecha y hora de generación: ${this.#formatFechaHora(fechaGeneracion)}`,
        startX + 16,
        startY + 38,
        { width: contentWidth - 32 }
      )
      .text(
        `Solicitado por: ${solicitanteCorreo}   |   Total de personas activas: ${totalPersonas}`,
        startX + 16,
        startY + 53,
        { width: contentWidth - 32 }
      );

    doc.y = startY + 92;
  }

  #drawPersonCard(doc, persona, index, contentWidth) {
    const startX = doc.page.margins.left;
    let cursorY = doc.y;

    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(`${index + 1}. ${persona.nombreCompleto}`, startX, cursorY, {
        width: contentWidth,
      });

    cursorY = doc.y + 2;
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(10)
      .text(
        `Fecha de nacimiento: ${persona.fechaNacimiento}   |   Edad: ${persona.edad} años   |   Ciudad: ${persona.ciudad}`,
        startX,
        cursorY,
        { width: contentWidth }
      );

    cursorY = doc.y + 6;
    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Teléfonos:', startX + 8, cursorY, { width: contentWidth - 8 });

    cursorY = doc.y + 2;
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
    if (persona.telefonos.length === 0) {
      doc.text('Sin registros', startX + 18, cursorY, { width: contentWidth - 18 });
    } else {
      for (const tel of persona.telefonos) {
        const estadoTexto = tel.activo ? 'Activo' : 'Inactivo';
        doc.text(
          `• ${tel.numero} — ${tel.tipo} (${estadoTexto})`,
          startX + 18,
          doc.y,
          { width: contentWidth - 18 }
        );
      }
    }

    cursorY = doc.y + 4;
    doc
      .fillColor('#1e293b')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('Perfiles en redes sociales:', startX + 8, cursorY, {
        width: contentWidth - 8,
      });

    cursorY = doc.y + 2;
    doc.font('Helvetica').fontSize(9.5).fillColor('#334155');
    if (persona.perfilesSociales.length === 0) {
      doc.text('Sin registros', startX + 18, cursorY, { width: contentWidth - 18 });
    } else {
      for (const perfil of persona.perfilesSociales) {
        doc.text(`• ${perfil.redSocial}: ${perfil.urlPerfil}`, startX + 18, doc.y, {
          width: contentWidth - 18,
        });
      }
    }

    const dividerY = doc.y + 8;
    doc
      .save()
      .moveTo(startX, dividerY)
      .lineTo(startX + contentWidth, dividerY)
      .strokeColor('#cbd5e1')
      .lineWidth(0.75)
      .stroke()
      .restore();

    doc.y = dividerY + 10;
  }

  async generate({ personas, solicitanteCorreo, fechaGeneracion = new Date() }) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: 45, bottom: 55, left: 45, right: 45 },
          bufferPages: true,
          info: {
            Title: 'Reporte de Personal Registrado',
            Author: solicitanteCorreo || 'srv-reportes',
          },
        });

        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        const contentWidth =
          doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const maxBottomY = doc.page.height - doc.page.margins.bottom - 10;

        this.#drawHeader(
          doc,
          {
            fechaGeneracion,
            solicitanteCorreo,
            totalPersonas: personas.length,
          },
          contentWidth
        );

        if (personas.length === 0) {
          doc
            .fillColor('#475569')
            .font('Helvetica')
            .fontSize(12)
            .text('No hay personas activas registradas para mostrar en este reporte.', {
              width: contentWidth,
              align: 'center',
            });
        } else {
          for (let i = 0; i < personas.length; i += 1) {
            const persona = personas[i];
            const estimatedHeight = this.#estimatePersonBlockHeight(
              doc,
              persona,
              contentWidth
            );

            if (doc.y + estimatedHeight > maxBottomY && doc.y > doc.page.margins.top + 20) {
              doc.addPage();
            }

            this.#drawPersonCard(doc, persona, i, contentWidth);
          }
        }

        const range = doc.bufferedPageRange();
        const totalPages = range.count;
        for (let i = 0; i < totalPages; i += 1) {
          doc.switchToPage(range.start + i);
          const footerY = doc.page.height - doc.page.margins.bottom + 14;
          doc
            .fillColor('#64748b')
            .font('Helvetica')
            .fontSize(9)
            .text(
              `Página ${i + 1} de ${totalPages}`,
              doc.page.margins.left,
              footerY,
              {
                width: contentWidth,
                align: 'center',
                lineBreak: false,
              }
            );
        }

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}

module.exports = PdfKitReportGenerator;
