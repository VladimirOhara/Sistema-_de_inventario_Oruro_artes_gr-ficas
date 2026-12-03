const router = require('express').Router();
const ctrl = require('../controllers/movimientos.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION', 'VENTAS'), ctrl.listar);
router.post('/', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION', 'VENTAS'), ctrl.crear);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.eliminar);

module.exports = router;
