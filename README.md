# Sistema Informático de Control de Inventarios — Oruro Artes Gráficas S.R.L.

Backend en **Node.js + Express + MySQL** con arquitectura en capas (`config`, `controllers`, `database`, `repositories`, `routes`, `services`), autenticación **JWT**, control de acceso por **Rol** y portal web integrado (`public/index.html`).

## Requisitos previos
- **Node.js** 18 o superior
- **MySQL** (por ejemplo, XAMPP con el servicio MySQL iniciado)

## Pasos para instalar y probar

1. **Descomprimir el proyecto** y abrir una terminal dentro de la carpeta `oag-inventarios-backend`.
2. **Revisar `.env`** (si usas XAMPP por defecto, `DB_USER=root` y `DB_PASSWORD=` vacío ya vienen listos).
3. **Instalar dependencias:**
   ```bash
   npm install
   ```
4. **Crear la base de datos y cargar los datos de ejemplo:**
   ```bash
   npm run init-db
   ```
   *(Alternativa manual: importar `database/schema.sql` y luego `database/seed.sql` en phpMyAdmin).*
5. **Iniciar el servidor:**
   ```bash
   npm start
   ```
6. **Abrir en el navegador:**
   - Visita **http://localhost:3000** y haz clic en la pestaña **Sistema** de la barra superior.
   - Si deseas ver tus diagramas en las pestañas académicas, copia tu carpeta `Imagenes/` dentro de `public/`.

## Usuarios de prueba (Roles RBAC)
Al iniciar el servidor se crean automáticamente estas 4 cuentas:

| Usuario | Contraseña | Rol | Permisos |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | `ADMIN` | Acceso total + gestión de usuarios y roles |
| `encargado` | `encargado123` | `ENCARGADO` | Almacenes 1 y 2, materiales, movimientos, proveedores, facturas y alertas |
| `produccion` | `produccion123` | `PRODUCCION` | Consulta de materiales, movimientos de producción y productos |
| `ventas` | `ventas123` | `VENTAS` | Clientes, cotizaciones, paquetes de entrega y consulta de productos |
