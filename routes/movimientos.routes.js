const router = require('express').Router();
const ctrl = require('../controllers/movimientos.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/', ctrl.listar);
router.post('/', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION', 'VENTAS'), ctrl.crear);

module.exports = router;
