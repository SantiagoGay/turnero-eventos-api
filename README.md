# Turnero de Eventos — API REST

API REST para una **plataforma de clases, talleres y turnos con cupo**: los organizadores publican eventos (una clase de yoga, un taller de cerámica, un turno de consultoría grupal) y los usuarios reservan su lugar.

Proyecto integrador de *Programación Backend II* (Coderhouse). Parte de la arquitectura del proyecto de Backend I (un turnero de servicios y reservas) y la lleva a una plataforma de eventos con usuarios, roles e inscripciones.

## Temática

| Concepto del curso | En este proyecto |
|--------------------|------------------|
| Event | Clase, taller o turno grupal con fecha, lugar y cupo |
| Category | Rubro del evento (bienestar, arte, tecnología…) |
| Ticket / Enrollment | **Reservation**: el lugar que un usuario reserva en un evento |
| Organizer | Profesor, instructor o estudio que publica los eventos |
| User | Persona que reserva un lugar |

## Estado de las entregas

Cada pre-entrega vive en su propia rama y cada rama parte de la anterior:

| Rama | Contenido |
|------|-----------|
| `pre-entrega-1` | Refactor arquitectónico: Express por capas, health check, estructura de events y sessions |
| `pre-entrega-2` | Registro seguro de usuarios con bcrypt |
| `pre-entrega-3` | Login con JWT en cookie HTTP Only, `/current` y logout |
| `pre-entrega-4` | Autenticación centralizada con Passport.js |
| `pre-entrega-5` | Roles, matriz de permisos y autorización |

**Esta rama: `pre-entrega-2`.**

## Tecnologías

| Tecnología | Uso |
|------------|-----|
| Node.js 20+ (ESM) | Entorno de ejecución, módulos `import` / `export` |
| Express 5 | Servidor HTTP, routers y middlewares; los errores de los controllers async llegan solos al manejador central |
| MongoDB Atlas + Mongoose 9 | Persistencia |
| bcrypt | Hash de contraseñas |
| Zod 4 | Validación y normalización de los datos que llegan en el body |
| dotenv | Variables de entorno |
| node:test + mongodb-memory-server | Tests de punta a punta con una base en memoria |

## Instalación

```bash
git clone <url-del-repo>
cd turnero-eventos-api
npm install
cp .env.example .env    # completar MONGO_URL
npm run dev
```

Con el servidor levantado: `http://localhost:8080/api/health`.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `PORT` | No (default `8080`) | Puerto del servidor HTTP |
| `NODE_ENV` | No (default `development`) | `development` o `production` |
| `MONGO_URL` | Sí | URI de conexión a MongoDB Atlas |
| `JWT_SECRET` | No en esta etapa | Secreto para firmar los JWT (se usa desde la pre-entrega 3) |

El `.env` no se sube al repositorio (está en `.gitignore`); `.env.example` documenta las claves sin valores reales. Si falta `MONGO_URL` la app no arranca y avisa qué variable falta.

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm start` | Levanta el servidor |
| `npm run dev` | Levanta el servidor y lo reinicia con cada cambio (`node --watch`) |
| `npm test` | Corre los tests con un MongoDB en memoria (no toca la base del `.env`) |

## Estructura de carpetas

```
src/
├── app.js                  # configura Express (middlewares, rutas, errores); NO levanta el server
├── server.js               # conecta a MongoDB y levanta el servidor
├── config/                 # variables de entorno y conexión a MongoDB
├── routes/                 # index.js monta health, events y sessions bajo /api
├── controllers/            # coordinan request/response
├── services/               # lógica de negocio
├── repositories/           # acceso a datos que consumen los services
├── dao/                    # único lugar donde se usan los modelos de Mongoose
├── dto/                    # user.dto.js: forma pública del usuario (sin password)
├── models/                 # User.js y Event.js
├── middlewares/            # validación con Zod, errores centralizados y 404
├── validations/            # schemas de Zod (registro de usuarios)
└── utils/                  # hash.js (bcrypt reutilizable) y errores de negocio
tests/                      # tests de punta a punta
```

Flujo de una petición: `route → controller → service → repository → DAO → model`.

## Rutas disponibles

| Método | Ruta | Descripción | Respuesta |
|--------|------|-------------|-----------|
| GET | `/api/health` | Estado del servidor | `200 { "status": "ok", "message": "Servidor activo" }` |
| GET | `/api/events` | Lista los eventos | `200 { "status": "success", "payload": [] }` |
| POST | `/api/sessions/register` | Registra un usuario con rol `user` | `201` con el usuario, sin `password` |
| POST | `/api/sessions/login` | Login (estructura inicial, sin lógica) | `501` |

## Registro de usuarios

`POST /api/sessions/register`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `first_name` | string | Obligatorio |
| `last_name` | string | Obligatorio |
| `email` | string | Obligatorio, formato de email válido, único. Se guarda normalizado (sin espacios y en minúsculas) |
| `password` | string | Obligatorio, mínimo 8 caracteres. Se guarda hasheada con bcrypt |

Cualquier otro campo se descarta. En particular, **el `role` no se puede elegir en el registro público**: todos los usuarios se crean con rol `user`.

Flujo: `sessions.router` (valida con Zod) → `sessions.controller` → `sessions.service` (verifica email único y hashea con `utils/hash.js`) → `users.repository` → `users.dao` → modelo `User`. La respuesta pasa por `dto/user.dto.js`, que nunca incluye la contraseña.

Request:

```json
{ "first_name": "Ana", "last_name": "Pérez", "email": "Ana@Mail.com ", "password": "Secreta123" }
```

Respuesta `201`:

```json
{
  "status": "success",
  "payload": { "id": "665f2a...", "first_name": "Ana", "last_name": "Pérez", "email": "ana@mail.com", "role": "user" }
}
```

| Caso | Código | `message` |
|------|--------|-----------|
| Faltan campos o vienen vacíos | 400 | `Faltan campos obligatorios` (el array `errors` detalla cuáles) |
| Email con formato inválido | 400 | `El email no tiene un formato válido` |
| Contraseña de menos de 8 caracteres | 400 | `La contraseña debe tener al menos 8 caracteres` |
| Email ya registrado | 409 | `El email ya está registrado` |

### Cómo probarlo

Con el servidor levantado (`npm run dev`):

```bash
curl -i -X POST http://localhost:8080/api/sessions/register \
  -H "Content-Type: application/json" \
  -d '{"first_name":"Ana","last_name":"Pérez","email":"Ana@Mail.com ","password":"Secreta123"}'
```

Repetir el mismo request devuelve `409`. En MongoDB Atlas (colección `users`) se ve que `password` es un hash `$2b$10$...` y no el texto original.

`npm test` cubre automáticamente los seis casos de la consigna: registro exitoso, campos faltantes, email inválido, email duplicado, contraseña hasheada en la base y respuesta sin contraseña.

Errores: las rutas inexistentes responden `404` y un body JSON mal formado responde `400`, siempre con la forma `{ "status": "error", "message": "..." }`.
