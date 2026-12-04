const express = require('express');
const usuarioController = require('../controllers/usuario.controller');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res, next) => usuarioController.listar(req, res, next));
router.get('/completo', (req, res, next) => usuarioController.listar(req, res, next));
router.get('/:id', (req, res, next) => usuarioController.obtenerPorId(req, res, next));
router.post('/', (req, res, next) => usuarioController.crear(req, res, next));
router.put('/:id', (req, res, next) => usuarioController.actualizar(req, res, next));
router.delete('/:id', (req, res, next) => usuarioController.eliminar(req, res, next));

module.exports = router;
