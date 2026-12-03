const provRepo = require('../repositories/proveedor.repository');

async function listarProveedores(req, res, next) {
  try { res.json({ ok: true, data: await provRepo.findAllProveedores() }); } catch (err) { next(err); }
}

async function crearProveedor(req, res, next) {
  try {
    const data = await provRepo.createProveedor(req.body);
    res.status(201).json({ ok: true, data, message: 'Proveedor registrado' });
  } catch (err) { next(err); }
}

async function actualizarProveedor(req, res, next) {
  try {
    const data = await provRepo.updateProveedor(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Proveedor no encontrado' });
    res.json({ ok: true, data, message: 'Proveedor actualizado' });
  } catch (err) { next(err); }
}

async function eliminarProveedor(req, res, next) {
  try {
    const result = await provRepo.deleteProveedor(req.params.id);
    if (!result.deleted) return res.status(404).json({ ok: false, message: 'Proveedor no encontrado' });
    res.json({ ok: true, message: result.soft ? 'Proveedor archivado (tiene facturas)' : 'Proveedor eliminado' });
  } catch (err) { next(err); }
}

async function listarPaquetes(req, res, next) {
  try { res.json({ ok: true, data: await provRepo.findAllPaquetes() }); } catch (err) { next(err); }
}

async function crearPaquete(req, res, next) {
  try {
    const data = await provRepo.createPaquete(req.body);
    res.status(201).json({ ok: true, data, message: 'Paquete de proveedor registrado' });
  } catch (err) { next(err); }
}

async function listarFacturas(req, res, next) {
  try { res.json({ ok: true, data: await provRepo.findAllFacturas() }); } catch (err) { next(err); }
}

async function crearFactura(req, res, next) {
  try {
    const data = await provRepo.createFactura(req.body);
    res.status(201).json({ ok: true, data, message: 'Factura registrada' });
  } catch (err) { next(err); }
}

async function actualizarFactura(req, res, next) {
  try {
    const data = await provRepo.updateFactura(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Factura no encontrada' });
    res.json({ ok: true, data, message: 'Factura actualizada' });
  } catch (err) { next(err); }
}

async function eliminarFactura(req, res, next) {
  try {
    const ok = await provRepo.deleteFactura(req.params.id);
    if (!ok) return res.status(404).json({ ok: false, message: 'Factura no encontrada' });
    res.json({ ok: true, message: 'Factura eliminada' });
  } catch (err) { next(err); }
}

module.exports = {
  listarProveedores,
  crearProveedor,
  actualizarProveedor,
  eliminarProveedor,
  listarPaquetes,
  crearPaquete,
  listarFacturas,
  crearFactura,
  actualizarFactura,
  eliminarFactura
};
