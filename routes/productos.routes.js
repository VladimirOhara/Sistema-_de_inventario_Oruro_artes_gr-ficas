const router = require('express').Router();
const ctrl = require('../controllers/productos.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/', ctrl.listarProductos);
router.post('/', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION'), ctrl.crearProducto);
router.put('/:id', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION'), ctrl.actualizarProducto);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.eliminarProducto);
router.get('/:id/receta', ctrl.obtenerReceta);
router.post('/:id/receta', authorizeRoles('ADMIN', 'PRODUCCION'), ctrl.guardarReceta);
router.get('/paquetes/lista', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.listarPaquetesProducto);
router.post('/paquetes', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.crearPaqueteProducto);
router.put('/paquetes/:id', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.actualizarEntrega);
router.patch('/paquetes/:id/entrega', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.actualizarEntrega);
router.delete('/paquetes/:id', authorizeRoles('ADMIN'), ctrl.eliminarPaqueteProducto);

module.exports = router;
