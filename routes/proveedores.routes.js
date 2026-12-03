const router = require('express').Router();
const ctrl = require('../controllers/proveedores.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION'), ctrl.listarProveedores);
router.post('/', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.crearProveedor);
router.put('/:id', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.actualizarProveedor);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.eliminarProveedor);
router.get('/paquetes', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.listarPaquetes);
router.post('/paquetes', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.crearPaquete);
router.get('/facturas', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.listarFacturas);
router.post('/facturas', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.crearFactura);
router.put('/facturas/:id', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.actualizarFactura);
router.delete('/facturas/:id', authorizeRoles('ADMIN'), ctrl.eliminarFactura);

module.exports = router;
