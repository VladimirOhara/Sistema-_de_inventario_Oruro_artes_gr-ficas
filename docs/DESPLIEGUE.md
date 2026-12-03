# Publicar OAG V3.0 en internet

Arquitectura recomendada: **un solo servicio Node** (sirve portal + API, mismo dominio, sin CORS) + **MySQL externo** + **almacenamiento persistente para PDFs**.

> Los planes gratuitos cambian con frecuencia: **verifica precios y límites vigentes** de cada proveedor antes de decidir. Lo que NO debes asumir: que un plan gratuito incluya MySQL ni disco persistente.

## Piezas necesarias
| Pieza | Opciones |
|---|---|
| Servidor Node.js | Render, Railway, un VPS (Hetzner, DigitalOcean, etc.) |
| MySQL compatible | MySQL del propio proveedor (Railway), Aiven, TiDB Cloud, o MySQL/MariaDB en un VPS |
| PDFs persistentes | (a) Disco/volumen persistente montado en `STORAGE_DIR` (Render Disk de pago, Railway Volume, VPS) **o** (b) S3 compatible: Cloudflare R2, Backblaze B2, AWS S3 |

El disco normal de Render/Railway **se borra** en cada reinicio/redespliegue: sin volumen o S3, los PDF se perderían.

## Variables de entorno (producción)
```
NODE_ENV=production
JWT_SECRET=<48+ caracteres aleatorios>
DATABASE_URL=mysql://usuario:clave@host:puerto/base     # o DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME
DB_SSL=true                                             # si el proveedor lo exige
ADMIN_INITIAL_PASSWORD=<mínimo 10 caracteres>
SEED_DEFAULT_USERS=false
MAX_PDF_MB=10
# Opción A (volumen):  STORAGE_DIR=/var/data/oag
# Opción B (S3):       STORAGE_DRIVER=s3 + S3_BUCKET, S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY
#                      y ejecutar:  npm install @aws-sdk/client-s3   (y subir el cambio)
CORS_ORIGINS=                                           # solo si el frontend va en otro dominio
```
`PORT` lo inyecta el proveedor (el servidor ya usa `process.env.PORT` y escucha en `0.0.0.0`).

## Opción 1 — Render
1. Sube el repo a GitHub. En Render: *New → Blueprint* (usa `render.yaml`) o *New → Web Service*.
2. Build: `npm ci` · Start: `npm run init-db && npm start` (init-db es seguro de repetir).
3. Crea la base MySQL externa y pega su `DATABASE_URL`.
4. PDFs: añade un **Disk** (plan de pago) montado en `/var/data` con `STORAGE_DIR=/var/data/oag`, o usa S3/R2.
5. Health check: `/api/health`.

## Opción 2 — Railway
1. *New Project → Deploy from GitHub*. Añade el servicio **MySQL**; copia su URL a `DATABASE_URL` (o referencia sus variables).
2. Añade un **Volume** montado en `/data` y `STORAGE_DIR=/data/oag`, o usa S3/R2.
3. Start command: `npm run init-db && npm start`.

## Opción 3 — VPS (Ubuntu)
```bash
sudo apt install -y nodejs npm mariadb-server nginx
git clone <repo> && cd <repo> && npm ci --omit=dev
cp .env.example .env && nano .env        # valores de producción
npm run init-db
sudo npm i -g pm2 && pm2 start index.js --name oag && pm2 save
```
Nginx como proxy a `127.0.0.1:3000` con HTTPS (certbot) y `client_max_body_size 12m;`. Respalda `STORAGE_DIR` junto con la BD.

## Frontend en otro dominio (opcional)
Si publicas `index.html` por separado (p. ej. GitHub Pages), edita en `index.html`:
`window.OAG_API_URL = 'https://TU-BACKEND/api'` y pon el dominio del frontend en `CORS_ORIGINS` del backend.

## Lista de verificación tras publicar
- [ ] `GET /api/health` → `ok: true`, `base_de_datos: ok`
- [ ] Inicio de sesión con el `admin` creado por `ADMIN_INITIAL_PASSWORD`
- [ ] Subir un PDF, **reiniciar/redesplegar** y comprobar que sigue disponible
- [ ] `admin/admin123` devuelve 401
- [ ] Copias de seguridad de BD y archivos programadas
