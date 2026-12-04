const express = require('express');
const telefonoController = require('../controllers/telefono.controller');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res, next) => telefonoController.listar(req, res, next));
router.get('/usuario/:usuarioId', (req, res, next) =>
  telefonoController.listarPorUsuario(req, res, next)
);
router.post('/', (req, res, next) => telefonoController.crear(req, res, next));
router.put('/:id', (req, res, next) => telefonoController.actualizar(req, res, next));
router.delete('/:id', (req, res, next) => telefonoController.eliminar(req, res, next));

module.exports = router;
