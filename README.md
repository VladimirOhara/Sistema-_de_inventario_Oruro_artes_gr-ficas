# Sistema de Inventarios OAG — V3.0

Sistema de control de inventarios, cotizaciones y portal de clientes de **Oruro Artes Gráficas S.R.L.**
Una sola aplicación: **API Node.js/Express + MySQL/MariaDB** que además sirve el portal web (`index.html`).

## Novedades de la V3.0
- **Cotizaciones con PDF adjunto**: subir, ver, descargar, reemplazar y quitar (con permisos por rol).
- Búsqueda, filtro por estado y paginación en la tabla de cotizaciones; columna **PDF**.
- Portal del cliente: cada cliente ve y descarga **solo** los PDF de sus cotizaciones.
- Configuración 100 % por `.env` (XAMPP local en el puerto **3307**, hosting en producción).
- `npm run init-db` **idempotente y no destructivo** + sistema de migraciones (`database/migrations`).
- Seguridad: JWT obligatorio en producción, CORS por lista blanca, cabeceras de seguridad, límite de peticiones, errores centralizados, precios de cotización tomados siempre de la BD, cuentas demo desactivadas en producción.
- Almacenamiento de archivos intercambiable: disco local o S3 compatible (R2, B2, AWS, MinIO).
- Pulido visual discreto (transiciones, KPIs, tablas, adaptación móvil) conservando la identidad OAG.

## Tecnologías
Node.js ≥ 18 · Express 4 · mysql2 · JWT + bcryptjs · MySQL 5.7+/8 o MariaDB 10.x · HTML + Tailwind (CDN) + JavaScript.

## Requisitos
- Node.js 18 o superior
- XAMPP con **MySQL/MariaDB encendido en el puerto 3307**
  (el puerto 3306 queda para MySQL Server 9.7; este proyecto **no lo usa ni lo modifica**)

## Instalación local (XAMPP)
1. Verifica en XAMPP → *Config* de MySQL que el puerto es `3307` y enciende MySQL.
2. En la carpeta del proyecto:
   ```cmd
   copy .env.example .env      (o usa el .env que ya viene en el ZIP local)
   npm install
   npm run init-db
   npm start
   ```
3. Abre **http://localhost:3000** → pestaña *Sistema*.

`.env` local esperado:
```
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=root
DB_PASSWORD=
DB_NAME=oag_inventarios
```
Genera tu `JWT_SECRET` con: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### Cuentas de desarrollo (solo si `SEED_DEFAULT_USERS=true`)
| Rol | Usuario | Contraseña |
|---|---|---|
| ADMIN | `admin` | `admin123` |
| ENCARGADO | `encargado` | `encargado123` |
| PRODUCCION | `produccion` | `produccion123` |
| VENTAS | `ventas` | `ventas123` |
| CLIENTE | `cliente` | `cliente123` |

> En producción estas cuentas **no se crean**. Define `ADMIN_INITIAL_PASSWORD` para crear el administrador.

## PDF de cotizaciones
| Acción | Endpoint | Roles |
|---|---|---|
| Subir / reemplazar | `PUT /api/clientes/cotizaciones/:id/pdf` (cuerpo `application/pdf`, cabecera `X-File-Name`) | ADMIN, VENTAS |
| Ver / descargar (`?descargar=1`) | `GET /api/clientes/cotizaciones/:id/pdf` | ADMIN, ENCARGADO, VENTAS, CLIENTE (solo el dueño) |
| Quitar | `DELETE /api/clientes/cotizaciones/:id/pdf` | ADMIN, VENTAS |

Validaciones: extensión `.pdf`, `Content-Type: application/pdf`, firma `%PDF-`, tamaño máximo (`MAX_PDF_MB`, 10 por defecto), rechazo de PDF con `/JavaScript`, `/JS` o `/Launch`, nombre almacenado aleatorio (UUID) generado por el servidor, ruta confinada al directorio de almacenamiento. El PDF no se guarda en la BD: la tabla `cotizacion_archivo` guarda solo la referencia y metadatos. Los archivos se sirven **únicamente a través del backend** (con JWT).

## Estructura
```
index.js                 Servidor Express (API + portal)
config/                  env.js, JWT y roles
middlewares/security.js  Cabeceras, CORS, límite de peticiones
routes/ controllers/ services/ repositories/   Capas de la API
services/storage.service.js   Almacenamiento local o S3
database/
  schema.sql  seed.sql        Esquema y datos base (idempotentes)
  migrations/                 Cambios versionados (se aplican una sola vez)
  init.js  connection.js
Imagenes/  index.html         Portal web
storage/                      Archivos subidos (ignorado por Git)
docs/DESPLIEGUE.md            Guía de publicación en internet
```

## Producción (resumen)
Variables mínimas: `NODE_ENV=production`, `JWT_SECRET` (≥32), `DATABASE_URL` (o `DB_*`), `ADMIN_INITIAL_PASSWORD`, y **almacenamiento persistente** para PDFs (`STORAGE_DIR` en un volumen, o `STORAGE_DRIVER=s3`). El servidor escucha en `process.env.PORT`. Guía completa en [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md).

## Subir a GitHub
```bash
git init
git add .
git status          # comprueba que NO aparezcan .env, node_modules ni storage/*
git commit -m "Sistema de Inventarios OAG V3.0"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
git push -u origin main
```
GitHub guarda **solo el código**; la base de datos no se sube. Si algún secreto llegó a subirse, cámbialo de inmediato.

## Scripts
`npm start` · `npm run dev` (nodemon) · `npm run init-db`
