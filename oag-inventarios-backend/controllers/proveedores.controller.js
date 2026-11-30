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

module.exports = { listarProveedores, crearProveedor, listarPaquetes, crearPaquete, listarFacturas, crearFactura };
