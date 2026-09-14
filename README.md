# MY_DOCTOR / MyDoctor - Backend

API REST en Node.js + Express 5 para la aplicacion de agenda de citas medicas MyDoctor, con base de datos MySQL en Clever Cloud.

## Requisitos

- Node.js 18 o superior
- Una base de datos MySQL (ya configurada en Clever Cloud)

## Puesta en marcha

1. Instalar dependencias:
   ```
   npm install
   ```

2. El archivo `.env` ya tiene las credenciales reales de Clever Cloud configuradas. Si alguna vez cambian, actualiza estos valores (usa `.env.example` como plantilla):
   ```
   DB_HOST=...
   DB_PORT=3306
   DB_USER=...
   DB_PASSWORD=...
   DB_NAME=...
   JWT_SECRET=...
   ```

3. Crear las tablas en la base de datos (solo la primera vez):
   ```
   npm run migrate
   ```

4. Sembrar datos iniciales (especialidades, especialistas de ejemplo, horarios y un usuario administrador):
   ```
   npm run seed
   ```
   Usuario administrador creado: `admin@mydoctor.app` / `Admin1234` (cambialo despues del primer ingreso).

5. Levantar el servidor en modo desarrollo (con recarga automatica):
   ```
   npm run dev
   ```
   O en modo normal:
   ```
   npm start
   ```

El servidor queda escuchando en `http://localhost:3000` (o el puerto que definas en `PORT`).

## Probar que funciona

```
curl http://localhost:3000/api/health
```

Debe responder `{"status":"ok","proyecto":"MY_DOCTOR / MyDoctor"}`.

Para que la app movil (Expo) se conecte desde tu telefono o emulador, usa la IP local de tu computador (no `localhost`), por ejemplo `http://192.168.1.10:3000/api`. Puedes ver tu IP local con `ipconfig` (Windows).

## Endpoints principales

| Metodo | Ruta | Descripcion | Auth |
|---|---|---|---|
| POST | /api/auth/register | Registrar usuario | No |
| POST | /api/auth/login | Iniciar sesion | No |
| GET | /api/auth/me | Datos del usuario autenticado | Si |
| PUT | /api/usuarios/me | Editar perfil propio | Si |
| PUT | /api/usuarios/me/contrasena | Cambiar contrasena | Si |
| GET | /api/especialidades | Listar especialidades | Si |
| GET | /api/especialistas?especialidad_id= | Listar especialistas | Si |
| GET | /api/especialistas/:id/horarios | Horarios disponibles de un especialista | Si |
| GET | /api/citas | Mis citas (o todas si es admin con ?todas=1) | Si |
| POST | /api/citas | Agendar cita | Si |
| PUT | /api/citas/:id | Modificar fecha/hora de una cita | Si |
| PATCH | /api/citas/:id/cancelar | Cancelar una cita | Si |
| GET | /api/notificaciones | Mis notificaciones | Si |

Las rutas protegidas requieren el header `Authorization: Bearer <token>` obtenido en login/register.

## Estructura

```
src/
  app.js                 Punto de entrada, registro de rutas
  config/db.js            Pool de conexion MySQL
  middleware/auth.js       Verificacion de JWT
  routes/                  Rutas por modulo
  db/schema.sql            Definicion de las 6 tablas
  db/migrate.js            Script para crear las tablas
  db/seed.js               Script para datos iniciales
```
