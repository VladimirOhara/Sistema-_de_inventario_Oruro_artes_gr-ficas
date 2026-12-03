const prodRepo = require('../repositories/producto.repository');

async function listarProductos(req, res, next) {
  try { res.json({ ok: true, data: await prodRepo.findAllProductos() }); } catch (err) { next(err); }
}

async function crearProducto(req, res, next) {
  try {
    const data = await prodRepo.createProducto(req.body);
    res.status(201).json({ ok: true, data, message: 'Producto registrado' });
  } catch (err) { next(err); }
}

async function actualizarProducto(req, res, next) {
  try {
    const data = await prodRepo.updateProducto(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    res.json({ ok: true, data, message: 'Producto actualizado' });
  } catch (err) { next(err); }
}

async function eliminarProducto(req, res, next) {
  try {
    const result = await prodRepo.deleteProducto(req.params.id);
    if (!result.deleted) return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    res.json({ ok: true, message: result.soft ? 'Producto archivado (tiene pedidos)' : 'Producto eliminado' });
  } catch (err) { next(err); }
}

async function obtenerReceta(req, res, next) {
  try { res.json({ ok: true, data: await prodRepo.getReceta(req.params.id) }); } catch (err) { next(err); }
}

async function guardarReceta(req, res, next) {
  try {
    const data = await prodRepo.addMaterialReceta(req.params.id, req.body);
    res.status(201).json({ ok: true, data, message: 'Material asociado al producto' });
  } catch (err) { next(err); }
}

async function listarPaquetesProducto(req, res, next) {
  try { res.json({ ok: true, data: await prodRepo.findAllPaquetesProducto() }); } catch (err) { next(err); }
}

async function crearPaqueteProducto(req, res, next) {
  try {
    const data = await prodRepo.createPaqueteProducto(req.body);
    res.status(201).json({ ok: true, data, message: 'Paquete de producto registrado' });
  } catch (err) { next(err); }
}

async function actualizarEntrega(req, res, next) {
  try {
    const data = await prodRepo.updateEntregaPaquete(req.params.id, req.body);
    if (!data) return res.status(404).json({ ok: false, message: 'Paquete no encontrado' });
    res.json({ ok: true, data, message: 'Entrega actualizada' });
  } catch (err) { next(err); }
}

async function eliminarPaqueteProducto(req, res, next) {
  try {
    const ok = await prodRepo.deletePaqueteProducto(req.params.id);
    if (!ok) return res.status(404).json({ ok: false, message: 'Paquete no encontrado' });
    res.json({ ok: true, message: 'Paquete de entrega eliminado' });
  } catch (err) { next(err); }
}

module.exports = {
  listarProductos,
  crearProducto,
  actualizarProducto,
  eliminarProducto,
  obtenerReceta,
  guardarReceta,
  listarPaquetesProducto,
  crearPaqueteProducto,
  actualizarEntrega,
  eliminarPaqueteProducto
};
