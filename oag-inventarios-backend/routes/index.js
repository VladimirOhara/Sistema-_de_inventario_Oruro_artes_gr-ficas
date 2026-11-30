const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/usuarios', require('./usuarios.routes'));
router.use('/almacenes', require('./almacenes.routes'));
router.use('/materiales', require('./materiales.routes'));
router.use('/proveedores', require('./proveedores.routes'));
router.use('/productos', require('./productos.routes'));
router.use('/clientes', require('./clientes.routes'));
router.use('/movimientos', require('./movimientos.routes'));

module.exports = router;
