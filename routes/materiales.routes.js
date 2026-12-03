const router = require('express').Router();
const ctrl = require('../controllers/materiales.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/categorias', ctrl.listarCategorias);
router.post('/categorias', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.crearCategoria);
router.get('/', authorizeRoles('ADMIN', 'ENCARGADO', 'PRODUCCION'), ctrl.listarMateriales);
router.post('/', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.crearMaterial);
router.put('/:id', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.actualizarMaterial);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.eliminarMaterial);

module.exports = router;
