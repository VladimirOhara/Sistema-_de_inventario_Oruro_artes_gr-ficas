const router = require('express').Router();
const ctrl = require('../controllers/clientes.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.listarClientes);
router.post('/', authorizeRoles('ADMIN', 'VENTAS'), ctrl.crearCliente);
router.get('/cotizaciones', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.listarCotizaciones);
router.post('/cotizaciones', authorizeRoles('ADMIN', 'VENTAS'), ctrl.crearCotizacion);
router.patch('/cotizaciones/:id/estado', authorizeRoles('ADMIN', 'VENTAS'), ctrl.actualizarEstadoCotizacion);

module.exports = router;
