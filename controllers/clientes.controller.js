const archivoCtrl = require('./cotizacion-archivo.controller');
const { getDriver } = require('../services/storage.service');
const clienteRepo = require('../repositories/cliente.repository');
const authService = require('../services/auth.service');

async function listarClientes(req, res, next) {
  try { res.json({ ok: true, data: await clienteRepo.findAllClientes() }); } catch (err) { next(err); }
}

async function crearCliente(req, res, next) {
  try {
    const data = await clienteRepo.createCliente(req.body);
    res.status(201).json({ ok: true, data, message: 'Cliente registrado' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return next(Object.assign(new Error('Ya existe un cliente con ese NIT/CI'), { status: 409 }));
    }
    next(err);
  }
}

async function actualizarCliente(req, res, next) {
  try {
    const data = await clienteRepo.updateCliente(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Cliente no encontrado' });
    res.json({ ok: true, data, message: 'Cliente actualizado' });
  } catch (err) { next(err); }
}

async function eliminarCliente(req, res, next) {
  try {
    const result = await clienteRepo.deleteCliente(req.params.id);
    if (!result.deleted) return res.status(404).json({ ok: false, message: 'Cliente no encontrado' });
    res.json({ ok: true, message: result.soft ? 'Cliente archivado (tiene compras registradas)' : 'Cliente eliminado' });
  } catch (err) { next(err); }
}

async function listarCotizaciones(req, res, next) {
  try { res.json({ ok: true, data: await clienteRepo.findAllCotizaciones() }); } catch (err) { next(err); }
}

async function crearCotizacion(req, res, next) {
  try {
    const data = await clienteRepo.createCotizacion(req.body);
    res.status(201).json({ ok: true, data, message: 'Cotización registrada' });
  } catch (err) { next(err); }
}

async function actualizarCotizacion(req, res, next) {
  try {
    const data = await clienteRepo.updateCotizacion(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Cotización no encontrada' });
    res.json({ ok: true, data, message: 'Cotización actualizada' });
  } catch (err) { next(err); }
}

async function eliminarCotizacion(req, res, next) {
  try {
    const clave = await archivoCtrl.borrarArchivoFisicoDeCotizacion(req.params.id);
    const ok = await clienteRepo.deleteCotizacion(req.params.id);
    if (ok && clave) { try { await getDriver().remove(clave); } catch (e) { console.warn('Archivo huérfano:', clave, e.message); } }
    if (!ok) return res.status(404).json({ ok: false, message: 'Cotización no encontrada' });
    res.json({ ok: true, message: 'Cotización eliminada' });
  } catch (err) { next(err); }
}

async function misCompras(req, res, next) {
  try {
    const idCliente = req.user.id_cliente || await authService.resolveClienteIdForUser(req.user);
    const data = await clienteRepo.findMisCompras(idCliente);
    res.json({ ok: true, data });
  } catch (err) { next(err); }
}

async function comprarProducto(req, res, next) {
  try {
    const idCliente = req.user.id_cliente || await authService.resolveClienteIdForUser(req.user);
    const data = await clienteRepo.registrarCompraCliente({
      id_cliente: idCliente,
      id_usuario: req.user.id_usuario,
      id_producto: Number(req.body.id_producto),
      cantidad: Number(req.body.cantidad),
      observaciones: req.body.observaciones
    });
    res.status(201).json({ ok: true, data, message: `¡Compra ${data.codigo_compra} realizada con éxito!` });
  } catch (err) { next(err); }
}

module.exports = {
  listarClientes,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
  listarCotizaciones,
  crearCotizacion,
  actualizarCotizacion,
  eliminarCotizacion,
  misCompras,
  comprarProducto
};
