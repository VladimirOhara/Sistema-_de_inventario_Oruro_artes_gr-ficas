const router = require('express').Router();
const ctrl = require('../controllers/usuarios.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.use(verifyToken);
router.get('/roles', authorizeRoles('ADMIN', 'ENCARGADO'), ctrl.getRoles);
router.get('/', authorizeRoles('ADMIN'), ctrl.getUsuarios);
router.post('/', authorizeRoles('ADMIN'), ctrl.createUsuario);
router.put('/:id', authorizeRoles('ADMIN'), ctrl.updateUsuario);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.deleteUsuario);

module.exports = router;
