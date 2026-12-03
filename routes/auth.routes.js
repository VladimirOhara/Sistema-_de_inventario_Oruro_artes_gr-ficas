const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');

router.post('/login', ctrl.login);
router.post('/register-cliente', ctrl.registerCliente);
router.post('/register', verifyToken, authorizeRoles('ADMIN'), ctrl.register);
router.get('/me', verifyToken, ctrl.me);

module.exports = router;
