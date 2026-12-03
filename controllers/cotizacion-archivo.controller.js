const crypto = require('crypto');
const pool = require('../database/connection');
const env = require('../config/env');
const { getDriver } = require('../services/storage.service');

const MAX_BYTES = env.storage.maxPdfMb * 1024 * 1024;
const err = (status, message) => Object.assign(new Error(message), { status });

async function getCotizacion(id) {
  const [[row]] = await pool.query('SELECT id_cotizacion, id_cliente FROM cotizacion WHERE id_cotizacion = ?', [id]);
  return row || null;
}
async function getArchivo(idCot) {
  const [[row]] = await pool.query('SELECT * FROM cotizacion_archivo WHERE id_cotizacion = ?', [idCot]);
  return row || null;
}
function parseId(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw err(400, 'Identificador inválido');
  return n;
}
function cleanName(raw) {
  let name = '';
  try { name = decodeURIComponent(String(raw || '')); } catch { name = String(raw || ''); }
  name = name.replace(/[\\/\u0000-\u001f<>:"|?*]/g, '_').trim().slice(0, 150);
  return name || 'cotizacion.pdf';
}

// Validación del contenido: extensión, MIME, tamaño, firma %PDF- y chequeo heurístico de PDFs activos.
function validarPdf(req) {
  const name = cleanName(req.headers['x-file-name']);
  if (!/\.pdf$/i.test(name)) throw err(400, 'Solo se permiten archivos con extensión .pdf');
  if (!req.is('application/pdf')) throw err(415, 'El tipo de contenido debe ser application/pdf');
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || buf.length === 0) throw err(400, 'No se recibió ningún archivo');
  if (buf.length > MAX_BYTES) throw err(413, `El archivo supera el máximo de ${env.storage.maxPdfMb} MB`);
  if (!buf.subarray(0, 1024).includes('%PDF-')) throw err(400, 'El archivo no es un PDF válido');
  const txt = buf.toString('latin1');
  if (/\/(JavaScript|JS|Launch)\b/.test(txt)) throw err(400, 'El PDF contiene elementos activos (JavaScript/Launch) y fue rechazado');
  return { name, buf };
}

async function subir(req, res, next) {
  let nuevaClave = null;
  try {
    const idCot = parseId(req.params.id);
    const cot = await getCotizacion(idCot);
    if (!cot) throw err(404, 'Cotización no encontrada');
    const { name, buf } = validarPdf(req);

    const storage = getDriver();
    nuevaClave = `cotizaciones/${idCot}/${crypto.randomUUID()}.pdf`;
    await storage.put(nuevaClave, buf);

    const previo = await getArchivo(idCot);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    await pool.query(`
      INSERT INTO cotizacion_archivo (id_cotizacion, nombre_original, clave_almacenamiento, driver, mime, tamano_bytes, sha256, subido_por)
      VALUES (?, ?, ?, ?, 'application/pdf', ?, ?, ?)
      ON DUPLICATE KEY UPDATE nombre_original = VALUES(nombre_original), clave_almacenamiento = VALUES(clave_almacenamiento),
        driver = VALUES(driver), tamano_bytes = VALUES(tamano_bytes), sha256 = VALUES(sha256),
        subido_por = VALUES(subido_por), subido_en = CURRENT_TIMESTAMP
    `, [idCot, name, nuevaClave, storage.name, buf.length, sha, req.user.id_usuario]);

    if (previo) { try { await getDriver().remove(previo.clave_almacenamiento); } catch (e) { console.warn('No se pudo borrar el PDF anterior:', e.message); } }
    res.status(previo ? 200 : 201).json({
      ok: true, message: previo ? 'PDF reemplazado correctamente' : 'PDF adjuntado correctamente',
      data: { id_cotizacion: idCot, nombre_original: name, tamano_bytes: buf.length }
    });
  } catch (e) {
    if (nuevaClave) { try { await getDriver().remove(nuevaClave); } catch { /* limpieza best-effort */ } }
    next(e);
  }
}

async function ver(req, res, next) {
  try {
    const idCot = parseId(req.params.id);
    const cot = await getCotizacion(idCot);
    if (!cot) throw err(404, 'Cotización no encontrada');
    // Un CLIENTE solo puede ver los PDF de SUS cotizaciones.
    if (req.user.rol === 'CLIENTE' && Number(req.user.id_cliente) !== cot.id_cliente) throw err(403, 'No tienes acceso a este documento');
    const arch = await getArchivo(idCot);
    if (!arch) throw err(404, 'Esta cotización no tiene PDF adjunto');

    let stream;
    try { stream = await getDriver().stream(arch.clave_almacenamiento); }
    catch { throw err(410, 'El archivo ya no está disponible en el almacenamiento del servidor'); }

    const descargar = req.query.descargar === '1';
    const fname = encodeURIComponent(arch.nombre_original);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', arch.tamano_bytes);
    res.setHeader('Content-Disposition', `${descargar ? 'attachment' : 'inline'}; filename*=UTF-8''${fname}`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    stream.on('error', next);
    stream.pipe(res);
  } catch (e) { next(e); }
}

async function quitar(req, res, next) {
  try {
    const idCot = parseId(req.params.id);
    const arch = await getArchivo(idCot);
    if (!arch) throw err(404, 'Esta cotización no tiene PDF adjunto');
    await pool.query('DELETE FROM cotizacion_archivo WHERE id_archivo = ?', [arch.id_archivo]);
    try { await getDriver().remove(arch.clave_almacenamiento); } catch (e) { console.warn('Archivo huérfano pendiente de limpiar:', arch.clave_almacenamiento, e.message); }
    res.json({ ok: true, message: 'PDF eliminado' });
  } catch (e) { next(e); }
}

// Usado al eliminar una cotización completa: borra el archivo físico (la fila cae por ON DELETE CASCADE).
async function borrarArchivoFisicoDeCotizacion(idCot) {
  const arch = await getArchivo(idCot);
  return arch ? arch.clave_almacenamiento : null;
}

module.exports = { subir, ver, quitar, borrarArchivoFisicoDeCotizacion, MAX_BYTES };
