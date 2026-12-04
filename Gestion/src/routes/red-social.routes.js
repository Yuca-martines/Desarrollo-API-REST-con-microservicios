const express = require('express');
const redSocialController = require('../controllers/red-social.controller');
const authMiddleware = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', (req, res, next) => redSocialController.listar(req, res, next));
router.post('/', (req, res, next) => redSocialController.crear(req, res, next));
router.put('/:id', (req, res, next) => redSocialController.actualizar(req, res, next));
router.delete('/:id', (req, res, next) => redSocialController.eliminar(req, res, next));

module.exports = router;
