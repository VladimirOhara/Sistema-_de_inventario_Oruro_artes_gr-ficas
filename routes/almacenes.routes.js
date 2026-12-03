const router = require('express').Router();
const ctrl = require('../controllers/almacenes.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/', ctrl.listar);
router.get('/alertas', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION', 'VENTAS'), ctrl.alertas);
router.get('/dashboard', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION', 'VENTAS'), ctrl.dashboard);
router.post('/', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.crear);

module.exports = router;
