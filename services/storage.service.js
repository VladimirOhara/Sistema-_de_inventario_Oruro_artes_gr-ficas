/**
 * Almacenamiento de archivos con dos drivers intercambiables:
 *  - local: disco (STORAGE_DIR). En producción debe ser un disco PERSISTENTE (volumen).
 *  - s3:    cualquier almacenamiento compatible S3 (AWS, Cloudflare R2, Backblaze, MinIO...).
 *           Requiere `npm install @aws-sdk/client-s3` (no es dependencia por defecto).
 * Las claves son relativas (p. ej. cotizaciones/12/<uuid>.pdf); nunca vienen del usuario.
 */
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const env = require('../config/env');

function localDriver() {
  const root = path.resolve(env.storage.dir);
  const resolveKey = (key) => {
    const full = path.resolve(root, key);
    if (full !== root && !full.startsWith(root + path.sep)) throw new Error('Ruta de almacenamiento inválida');
    return full;
  };
  return {
    name: 'local',
    async put(key, buffer) {
      const full = resolveKey(key);
      await fsp.mkdir(path.dirname(full), { recursive: true });
      const tmp = `${full}.${process.pid}.tmp`;
      await fsp.writeFile(tmp, buffer, { mode: 0o640 });
      await fsp.rename(tmp, full);
    },
    async stream(key) {
      const full = resolveKey(key);
      await fsp.access(full, fs.constants.R_OK);
      return fs.createReadStream(full);
    },
    async remove(key) {
      try { await fsp.unlink(resolveKey(key)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
  };
}

function s3Driver() {
  let sdk;
  try { sdk = require('@aws-sdk/client-s3'); } catch {
    throw new Error('STORAGE_DRIVER=s3 requiere ejecutar: npm install @aws-sdk/client-s3');
  }
  const c = env.storage.s3;
  if (!c.bucket || !c.accessKeyId || !c.secretAccessKey) throw new Error('Faltan S3_BUCKET, S3_ACCESS_KEY_ID o S3_SECRET_ACCESS_KEY');
  const client = new sdk.S3Client({
    region: c.region, endpoint: c.endpoint, forcePathStyle: c.forcePathStyle,
    credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey }
  });
  return {
    name: 's3',
    async put(key, buffer) {
      await client.send(new sdk.PutObjectCommand({ Bucket: c.bucket, Key: key, Body: buffer, ContentType: 'application/pdf' }));
    },
    async stream(key) {
      const out = await client.send(new sdk.GetObjectCommand({ Bucket: c.bucket, Key: key }));
      return out.Body;
    },
    async remove(key) {
      await client.send(new sdk.DeleteObjectCommand({ Bucket: c.bucket, Key: key }));
    }
  };
}

let driver;
function getDriver() {
  if (!driver) driver = env.storage.driver === 's3' ? s3Driver() : localDriver();
  return driver;
}

module.exports = { getDriver };
