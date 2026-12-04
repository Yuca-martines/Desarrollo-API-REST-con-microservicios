const express = require('express');
const perfilSocialController = require('../controllers/perfil-social.controller');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res, next) => perfilSocialController.listar(req, res, next));
router.get('/usuario/:usuarioId', (req, res, next) =>
  perfilSocialController.listarPorUsuario(req, res, next)
);
router.post('/', (req, res, next) => perfilSocialController.crear(req, res, next));
router.put('/:redSocialId/:usuarioId', (req, res, next) =>
  perfilSocialController.actualizar(req, res, next)
);
router.delete('/:redSocialId/:usuarioId', (req, res, next) =>
  perfilSocialController.eliminar(req, res, next)
);

module.exports = router;
