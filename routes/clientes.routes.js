const router = require('express').Router();
const ctrl = require('../controllers/clientes.controller');
const { verifyToken } = require('../config/auth.middleware');
const { authorizeRoles } = require('../config/role.middleware');
const express = require('express');
const archivoCtrl = require('../controllers/cotizacion-archivo.controller');

router.use(verifyToken);

// Portal simple del usuario CLIENTE
router.get('/mis-compras', authorizeRoles('CLIENTE'), ctrl.misCompras);
router.post('/comprar', authorizeRoles('CLIENTE'), ctrl.comprarProducto);

// Gestión administrativa / ventas de Clientes y Cotizaciones
router.get('/', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.listarClientes);
router.post('/', authorizeRoles('ADMIN', 'VENTAS'), ctrl.crearCliente);
router.put('/:id', authorizeRoles('ADMIN', 'VENTAS'), ctrl.actualizarCliente);
router.delete('/:id', authorizeRoles('ADMIN'), ctrl.eliminarCliente);

router.get('/cotizaciones', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS'), ctrl.listarCotizaciones);
router.post('/cotizaciones', authorizeRoles('ADMIN', 'VENTAS'), ctrl.crearCotizacion);
router.put('/cotizaciones/:id', authorizeRoles('ADMIN', 'VENTAS'), ctrl.actualizarCotizacion);
router.patch('/cotizaciones/:id/estado', authorizeRoles('ADMIN', 'VENTAS'), ctrl.actualizarCotizacion);
router.delete('/cotizaciones/:id', authorizeRoles('ADMIN'), ctrl.eliminarCotizacion);

// PDF adjunto de cotizaciones (V3.0). El cuerpo llega como binario application/pdf.
router.get('/cotizaciones/:id/pdf', authorizeRoles('ADMIN', 'ENCARGADO', 'VENTAS', 'CLIENTE'), archivoCtrl.ver);
router.put('/cotizaciones/:id/pdf', authorizeRoles('ADMIN', 'VENTAS'),
  express.raw({ type: 'application/pdf', limit: archivoCtrl.MAX_BYTES }), archivoCtrl.subir);
router.delete('/cotizaciones/:id/pdf', authorizeRoles('ADMIN', 'VENTAS'), archivoCtrl.quitar);

module.exports = router;
