const express = require('express');
const authController = require('../controllers/auth.controller');
const oauthController = require('../controllers/oauth.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const oauthGuardMiddleware = require('../middlewares/oauth-guard.middleware');

const router = express.Router();

// Registro y verificación por correo (EmailJS)
router.post('/registro', (req, res, next) => authController.registrar(req, res, next));
router.post('/verificar', (req, res, next) =>
  authController.verificarPorCodigo(req, res, next)
);
router.get('/verificar', (req, res, next) =>
  authController.verificarPorEnlace(req, res, next)
);
router.post('/reenviar-verificacion', (req, res, next) =>
  authController.reenviarVerificacion(req, res, next)
);
router.post('/login', (req, res, next) => authController.login(req, res, next));

// OAuth 2.0 Google
router.get('/google', oauthGuardMiddleware, (req, res, next) =>
  oauthController.iniciarGoogle(req, res, next)
);
router.get('/google/callback', oauthGuardMiddleware, (req, res, next) =>
  oauthController.callbackGoogle(req, res, next)
);

// OAuth 2.0 Facebook
router.get('/facebook', oauthGuardMiddleware, (req, res, next) =>
  oauthController.iniciarFacebook(req, res, next)
);
router.get('/facebook/callback', oauthGuardMiddleware, (req, res, next) =>
  oauthController.callbackFacebook(req, res, next)
);

// Canje de código OAuth por JWT y ruta de prueba en navegador
router.post('/oauth/token', (req, res, next) =>
  oauthController.intercambiarToken(req, res, next)
);
router.get('/oauth/resultado', (req, res, next) =>
  oauthController.resultado(req, res, next)
);

// Sesión protegida
router.get('/perfil', authMiddleware, (req, res, next) =>
  authController.perfil(req, res, next)
);

module.exports = router;
