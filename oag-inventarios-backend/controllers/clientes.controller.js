const clienteRepo = require('../repositories/cliente.repository');

async function listarClientes(req, res, next) {
  try { res.json({ ok: true, data: await clienteRepo.findAllClientes() }); } catch (err) { next(err); }
}

async function crearCliente(req, res, next) {
  try {
    const data = await clienteRepo.createCliente(req.body);
    res.status(201).json({ ok: true, data, message: 'Cliente registrado' });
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

async function actualizarEstadoCotizacion(req, res, next) {
  try {
    const data = await clienteRepo.updateEstadoCotizacion(req.params.id, req.body.estado);
    if (!data) return res.status(404).json({ ok: false, message: 'Cotización no encontrada' });
    res.json({ ok: true, data, message: 'Estado de cotización actualizado' });
  } catch (err) { next(err); }
}

module.exports = {
  listarClientes,
  crearCliente,
  listarCotizaciones,
  crearCotizacion,
  actualizarEstadoCotizacion
};
