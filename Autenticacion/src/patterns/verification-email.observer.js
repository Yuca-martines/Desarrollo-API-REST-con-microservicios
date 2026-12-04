const emailjs = require('@emailjs/nodejs');
const env = require('../config/env');
const Logger = require('../utils/logger');

/**
 * Observador concreto encargado de enviar el correo de verificación mediante EmailJS.
 * Si el envío falla, registra y reporta el error sin detener la operación principal.
 */
class VerificationEmailObserver {
  #logger;

  constructor(logger = Logger.getInstance()) {
    this.#logger = logger;
  }

  #isConfigured() {
    const { serviceId, templateId, publicKey, privateKey } = env.emailjs;
    return Boolean(serviceId && templateId && publicKey && privateKey);
  }

  async update(eventName, payload) {
    const { correo, nombre, codigo, enlace, tipo, expiraTexto } = payload;

    if (!this.#isConfigured()) {
      this.#logger.warn('EmailJS no está configurado; no se envió el correo de verificación', {
        eventName,
        correo,
      });
      return {
        enviado: false,
        detalle:
          'El servicio de correo (EmailJS) no está configurado en variables de entorno. Puedes solicitar reenvío más tarde.',
      };
    }

    try {
      const templateParams = {
        to_email: correo,
        email: correo,
        to_name: nombre,
        nombre,
        codigo: codigo || '',
        enlace: enlace || '',
        tipo,
        expira_en: expiraTexto,
        mensaje:
          tipo === 'enlace'
            ? `Verifica tu cuenta abriendo este enlace: ${enlace}`
            : `Tu código de verificación es: ${codigo}`,
      };

      await emailjs.send(
        env.emailjs.serviceId,
        env.emailjs.templateId,
        templateParams,
        {
          publicKey: env.emailjs.publicKey,
          privateKey: env.emailjs.privateKey,
        }
      );

      this.#logger.info('Correo de verificación enviado por EmailJS', {
        eventName,
        correo,
        tipo,
      });

      return { enviado: true };
    } catch (error) {
      this.#logger.error('Error al enviar correo de verificación con EmailJS', {
        eventName,
        correo,
        error: error?.text || error?.message || 'Error desconocido en EmailJS',
      });

      return {
        enviado: false,
        detalle:
          'No se pudo enviar el correo de verificación en este momento. Puedes solicitar un reenvío.',
      };
    }
  }
}

module.exports = VerificationEmailObserver;
