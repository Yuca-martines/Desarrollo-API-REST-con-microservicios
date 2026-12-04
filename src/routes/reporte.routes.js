const express = require('express');
const reporteController = require('../controllers/reporte.controller');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/personas', authMiddleware, (req, res, next) =>
  reporteController.generarPersonasPdf(req, res, next)
);

module.exports = router;
