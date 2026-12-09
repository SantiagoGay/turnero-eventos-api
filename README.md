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

**Esta rama: `pre-entrega-5`.**

## Tecnologías

| Tecnología | Uso |
|------------|-----|
| Node.js 20+ (ESM) | Entorno de ejecución, módulos `import` / `export` |
| Express 5 | Servidor HTTP, routers y middlewares; los errores de los controllers async llegan solos al manejador central |
| MongoDB Atlas + Mongoose 9 | Persistencia |
| bcrypt | Hash de contraseñas |
| jsonwebtoken | Generación y verificación de JWT |
| cookie-parser | Lectura de la cookie de sesión |
| Passport.js (`passport-local`, `passport-jwt`) | Estrategias de autenticación `register`, `login` y `current` |
| Zod 4 | Validación y normalización de los datos que llegan en el body |
| dotenv | Variables de entorno |
| node:test + mongodb-memory-server | Tests de punta a punta con una base en memoria |

## Instalación

```bash
git clone <url-del-repo>
cd turnero-eventos-api
npm install
cp .env.example .env    # completar MONGO_URL y JWT_SECRET
npm run seed            # (opcional) usuarios de prueba y eventos de ejemplo
npm run dev
```

Con el servidor levantado: `http://localhost:8080/api/health`.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `PORT` | No (default `8080`) | Puerto del servidor HTTP |
| `NODE_ENV` | No (default `development`) | `development` o `production` |
| `MONGO_URL` | Sí | URI de conexión a MongoDB Atlas |
| `JWT_SECRET` | Sí | Secreto para firmar los JWT. Nunca se escribe en el código |
| `JWT_EXPIRES_IN` | No (default `1h`) | Vencimiento del JWT (`1h`, `30m`, `7d`) |
| `SEED_PASSWORD` | No (default `Coder1234`) | Contraseña de los usuarios de prueba que crea `npm run seed` |

El `.env` no se sube al repositorio (está en `.gitignore`); `.env.example` documenta las claves sin valores reales. Si falta `MONGO_URL` o `JWT_SECRET` la app no arranca y avisa qué variable falta.

## Scripts

| Script | Descripción |
|--------|-------------|
| `npm start` | Levanta el servidor |
| `npm run dev` | Levanta el servidor y lo reinicia con cada cambio (`node --watch`) |
| `npm run seed` | Crea un usuario de prueba por rol y 3 eventos de ejemplo (no duplica si ya existen) |
| `npm test` | Corre los tests con un MongoDB en memoria (no toca la base del `.env`) |

## Estructura de carpetas

```
src/
├── app.js                  # configura Express (middlewares, rutas, errores); NO levanta el server
├── server.js               # conecta a MongoDB y levanta el servidor
├── config/                 # entorno, MongoDB, cookie, passport.config.js y roles.config.js (roles y permisos)
├── routes/                 # index.js monta health, events y sessions bajo /api
├── controllers/            # coordinan request/response
├── services/               # lógica de negocio
├── repositories/           # acceso a datos que consumen los services
├── dao/                    # único lugar donde se usan los modelos de Mongoose
├── dto/                    # user.dto.js (sin password) y event.dto.js
├── models/                 # User.js y Event.js
├── middlewares/            # auth (401), authorize (403 por rol y por propiedad), passport, validación, errores
├── validations/            # schemas de Zod (usuarios, roles y eventos) y parseWith
├── scripts/                # seed.js: usuarios de prueba y eventos de ejemplo
└── utils/                  # hash.js (bcrypt), jwt.js (firmar JWT) y errores de negocio
tests/                      # tests de punta a punta
```

Flujo de una petición: `route → controller → service → repository → DAO → model`.

## Roles

| Rol | Representa | Cómo se obtiene |
|-----|------------|-----------------|
| `user` | Persona que reserva lugares en clases y talleres | Rol por defecto de todo registro público |
| `organizer` | Profesor, instructor o estudio que publica eventos | Lo asigna un admin con `PATCH /api/users/:uid/role` |
| `admin` | Administración general de la plataforma | Lo asigna otro admin, o `npm run seed` |

**El registro público nunca crea `organizer` ni `admin`**: el campo `role` del body se descarta.

### Matriz de permisos

| Acción | Ruta | user | organizer | admin |
|--------|------|:----:|:---------:|:-----:|
| Consultar eventos publicados | `GET /api/events`, `GET /api/events/:eid` | ✅ | ✅ | ✅ |
| Crear eventos | `POST /api/events` | ❌ | ✅ | ✅ |
| Ver sus propios eventos (incluye borradores) | `GET /api/events/mine` | ❌ | ✅ | ✅ |
| Modificar / cancelar eventos propios | `PUT /api/events/:eid`, `PATCH /api/events/:eid/status` | ❌ | ✅ | ✅ |
| Modificar / cancelar cualquier evento | ídem | ❌ | ❌ | ✅ |
| Ver todos los usuarios | `GET /api/users`, `GET /api/users/:uid` | ❌ | ❌ | ✅ |
| Cambiar el rol de un usuario | `PATCH /api/users/:uid/role` | ❌ | ❌ | ✅ |

La matriz está definida en código en `src/config/roles.config.js` (`PERMISSIONS`). Las rutas usan esas constantes, por ejemplo `authorize(...PERMISSIONS.CREATE_EVENT)`, y no escriben roles sueltos.

### Middlewares de autorización

| Middleware | Archivo | Responde |
|------------|---------|----------|
| `authenticate` | `middlewares/auth.middleware.js` | `401` si no hay cookie o el JWT es inválido, venció o es de un usuario que ya no existe. Si todo está bien deja `{ id, email, role }` en `req.user` |
| `authorize(...roles)` | `middlewares/authorize.middleware.js` | `403` si `req.user.role` no está entre los roles permitidos |
| `authorizeEventOwner` | `middlewares/authorize.middleware.js` | `404` si el evento no existe; `403` si quien pide no es el organizer del evento ni admin |

Se encadenan en la ruta, en este orden:

```js
router.put('/:eid', authenticate, authorize(...PERMISSIONS.MANAGE_OWN_EVENTS), authorizeEventOwner, validateBody(updateEventSchema), updateEvent);
```

El rol se lee de la base en cada petición, no del JWT: si un admin cambia el rol de un usuario, el cambio rige desde la siguiente petición, sin esperar a que venza el token.

### 401 vs 403

| Código | Significa | Ejemplo | `message` |
|--------|-----------|---------|-----------|
| `401 Unauthorized` | **No hay sesión**: no sabemos quién sos | `POST /api/events` sin cookie | `No autenticado` |
| `403 Forbidden` | **Hay sesión, pero sin permiso**: sabemos quién sos y no podés hacerlo | `POST /api/events` con rol `user` | `No tenés permisos para realizar esta acción` |

Completan el cuadro `400` (datos inválidos), `404` (recurso inexistente) y `409` (conflicto con el estado actual, como modificar un evento cancelado o registrar un email repetido). Nunca se responde `500` por un problema de sesión o de permisos.

### Usuarios de prueba

`npm run seed` crea estos usuarios (contraseña `Coder1234`, o la de `SEED_PASSWORD`) y 3 eventos de `organizer@turnero.com` (2 publicados y 1 borrador):

| Email | Rol |
|-------|-----|
| `admin@turnero.com` | `admin` |
| `organizer@turnero.com` | `organizer` |
| `user@turnero.com` | `user` |

También se puede registrar un usuario por `POST /api/sessions/register` y pedirle a un admin que le cambie el rol.

## Rutas disponibles

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/health` | Público | Estado del servidor |
| POST | `/api/sessions/register` | Público | Registra un usuario con rol `user` |
| POST | `/api/sessions/login` | Público | Valida credenciales y guarda el JWT en la cookie `currentUser` |
| GET | `/api/sessions/current` | Con sesión | Devuelve `{ id, email, role }` del usuario autenticado |
| POST | `/api/sessions/logout` | Público | Borra la cookie de sesión |
| GET | `/api/events` | Público | Lista los eventos publicados |
| GET | `/api/events/mine` | organizer, admin | Lista los eventos propios en cualquier estado |
| GET | `/api/events/:eid` | Público | Detalle de un evento publicado (un borrador responde 404) |
| POST | `/api/events` | organizer, admin | Crea un evento a nombre del usuario autenticado |
| PUT | `/api/events/:eid` | organizer dueño, admin | Modifica los datos de un evento |
| PATCH | `/api/events/:eid/status` | organizer dueño, admin | Cambia el estado: `draft`, `published`, `cancelled`, `finished` |
| GET | `/api/users` | admin | Lista todos los usuarios (sin contraseñas) |
| GET | `/api/users/:uid` | admin | Detalle de un usuario |
| PATCH | `/api/users/:uid/role` | admin | Cambia el rol de un usuario |

### `GET /api/health`

```json
200 { "status": "ok", "message": "Servidor activo" }
```

## Eventos

### `POST /api/events`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `title` | string | Obligatorio |
| `description` | string | Opcional |
| `category` | string | Obligatorio |
| `date` | string ISO (`2026-12-20` o `2026-12-20T18:00:00-03:00`) | Obligatorio, no puede estar en el pasado |
| `location` | string | Obligatorio |
| `capacity` | number | Obligatorio, entero mayor a 0 |
| `price` | number | Obligatorio, mayor o igual a 0 |
| `status` | string | Opcional: `draft` (default) o `published` |

El `organizer` no se envía: es el usuario autenticado.

Request (con la cookie de un organizer):

```json
{ "title": "Taller de cerámica", "category": "Arte", "date": "2026-12-20T18:00:00-03:00", "location": "San Telmo", "capacity": 8, "price": 12000 }
```

Respuesta `201`:

```json
{
  "status": "success",
  "payload": {
    "id": "6690...", "title": "Taller de cerámica", "description": "", "category": "Arte",
    "date": "2026-12-20T21:00:00.000Z", "location": "San Telmo", "capacity": 8, "price": 12000,
    "status": "draft", "organizer": "665f..."
  }
}
```

Con rol `user` → `403 { "status": "error", "message": "No tenés permisos para realizar esta acción" }`. Sin cookie → `401 { "status": "error", "message": "No autenticado" }`.

### `PUT /api/events/:eid` y `PATCH /api/events/:eid/status`

`PUT` recibe cualquier subconjunto de los campos de arriba (salvo `status`). `PATCH /status` recibe `{ "status": "published" }`. Un evento cancelado ya no se puede modificar (`409`).

### `PATCH /api/users/:uid/role`

```json
{ "role": "organizer" }
```

Respuesta `200` con el usuario actualizado, sin contraseña.

### Probar los permisos con curl

```bash
# Como user: crear un evento da 403
curl -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" \
  -d '{"email":"user@turnero.com","password":"Coder1234"}' -c user.txt
curl -i -X POST http://localhost:8080/api/events -b user.txt -H "Content-Type: application/json" \
  -d '{"title":"Yoga","category":"Bienestar","date":"2027-01-10","location":"Palermo","capacity":10,"price":5000}'

# Como organizer: 201
curl -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" \
  -d '{"email":"organizer@turnero.com","password":"Coder1234"}' -c orga.txt
curl -i -X POST http://localhost:8080/api/events -b orga.txt -H "Content-Type: application/json" \
  -d '{"title":"Yoga","category":"Bienestar","date":"2027-01-10","location":"Palermo","capacity":10,"price":5000}'

# Ruta administrativa: organizer 403, admin 200
curl -i http://localhost:8080/api/users -b orga.txt
curl -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" \
  -d '{"email":"admin@turnero.com","password":"Coder1234"}' -c admin.txt
curl -i http://localhost:8080/api/users -b admin.txt
```

`npm test` cubre los casos de la consigna: `POST /api/events` con user (403) y con organizer (201), ruta administrativa con organizer (403) y con admin (200), rutas privadas sin cookie (401) y organizer modificando un evento ajeno (403), además del admin modificando eventos ajenos y el cambio de rol.

## Registro de usuarios

`POST /api/sessions/register`

| Campo | Tipo | Reglas |
|-------|------|--------|
| `first_name` | string | Obligatorio |
| `last_name` | string | Obligatorio |
| `email` | string | Obligatorio, formato de email válido, único. Se guarda normalizado (sin espacios y en minúsculas) |
| `password` | string | Obligatorio, mínimo 8 caracteres. Se guarda hasheada con bcrypt |

Cualquier otro campo se descarta. En particular, **el `role` no se puede elegir en el registro público**: todos los usuarios se crean con rol `user`.

Flujo: `sessions.router` → estrategia `register` de Passport (valida con Zod) → `sessions.service` (verifica email único y hashea con `utils/hash.js`) → `users.repository` → `users.dao` → modelo `User`. El controller responde con `dto/user.dto.js`, que nunca incluye la contraseña.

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

## Autenticación con Passport.js

Toda la autenticación pasa por estrategias de Passport, definidas en `src/config/passport.config.js`. `app.js` sólo llama a `initializePassport()` y a `passport.initialize()`; no se usan sesiones de servidor (`session: false`): la sesión vive en el JWT de la cookie.

| Estrategia | Tipo | Ruta | Qué hace |
|------------|------|------|----------|
| `register` | `passport-local` | `POST /api/sessions/register` | Valida y normaliza los datos (Zod), rechaza emails duplicados, hashea la contraseña con bcrypt y crea el usuario con rol `user` (el `role` del body se descarta) |
| `login` | `passport-local` | `POST /api/sessions/login` | Busca el usuario por email y compara la contraseña con bcrypt. Ante cualquier fallo, `Credenciales inválidas` |
| `current` | `passport-jwt` | `GET /api/sessions/current` | Lee el JWT de la cookie `currentUser`, verifica firma y vencimiento, confirma que el usuario siga existiendo y deja `{ id, email, role }` en `req.user` (con el rol actual de la base) |

- Las estrategias **sólo autentican**: el JWT y la cookie los genera el controller de login.
- Las rutas quedan limpias: `router.post('/login', passportCall('login'), login)`.
- `middlewares/passport.middleware.js` (`passportCall`) ejecuta la estrategia con un callback propio para responder siempre JSON con el formato de la API (`400`, `401`, `409`) en lugar del texto plano que Passport envía por defecto.
- `POST /api/sessions/logout` no pasa por Passport: sólo borra la cookie.
- El contrato externo es el mismo que en la pre-entrega 3: mismas rutas, mismos códigos y mismas respuestas.

### Preparado para providers externos

`passport.config.js` registra las estrategias desde un objeto `strategies`. Para sumar Google, GitHub u otro provider se instala su estrategia (por ejemplo `passport-google-oauth20`), se agrega una entrada a ese objeto y se crea su ruta en `sessions.router.js`. `app.js` no se toca.

## Login, sesión y logout

### Flujo de autenticación

1. `POST /api/sessions/login` busca al usuario por email y compara la contraseña con bcrypt.
2. Si coinciden (estrategia `login`), el controller genera un JWT (`utils/jwt.js`) con `{ id, email, role }`, firmado con `JWT_SECRET` y con vencimiento `JWT_EXPIRES_IN`. La contraseña nunca va en el token.
3. El token se guarda en la cookie `currentUser`: `httpOnly: true`, `sameSite: 'lax'`, `maxAge: 3600000` (1 hora) y `secure: true` sólo en producción.
4. En cada petición a una ruta privada, `middlewares/auth.middleware.js` (estrategia `current`) lee la cookie, verifica el JWT y deja `{ id, email, role }` en `req.user`. Sin cookie, o con un token manipulado o vencido, responde `401`.
5. `POST /api/sessions/logout` borra la cookie: desde ese momento `/current` vuelve a responder `401`.

### `POST /api/sessions/login`

Request:

```json
{ "email": "ana@mail.com", "password": "Secreta123" }
```

| Caso | Código | Respuesta |
|------|--------|-----------|
| Credenciales correctas | 200 | `{ "status": "success", "message": "Login correcto" }` + cookie `currentUser` |
| Email inexistente o contraseña incorrecta | 401 | `{ "status": "error", "message": "Credenciales inválidas" }` |
| Falta `email` o `password` | 400 | `{ "status": "error", "message": "Faltan campos obligatorios" }` |

El mensaje de `401` es siempre el mismo y la respuesta tarda lo mismo exista o no el email, para no revelar qué emails están registrados.

### `GET /api/sessions/current`

| Caso | Código | Respuesta |
|------|--------|-----------|
| Con cookie válida | 200 | `{ "status": "success", "payload": { "id": "665f2a...", "email": "ana@mail.com", "role": "user" } }` |
| Sin cookie, token inválido o vencido | 401 | `{ "status": "error", "message": "No autenticado" }` |

### `POST /api/sessions/logout`

```json
200 { "status": "success", "message": "Sesión cerrada" }
```

### Probar el flujo con curl

`-c` guarda las cookies que manda el servidor y `-b` las envía, como haría un navegador:

```bash
curl -X POST http://localhost:8080/api/sessions/login -H "Content-Type: application/json" \
  -d '{"email":"ana@mail.com","password":"Secreta123"}' -c cookies.txt
curl http://localhost:8080/api/sessions/current -b cookies.txt
curl -X POST http://localhost:8080/api/sessions/logout -b cookies.txt -c cookies.txt
curl http://localhost:8080/api/sessions/current -b cookies.txt     # 401
```

En Postman o Insomnia la cookie se guarda y se reenvía sola después del login.

`npm test` cubre los casos de la consigna: registro → login → `/current` → logout → `/current` con 401, login con email inexistente, login con contraseña incorrecta, `/current` sin cookie y `/current` con token manipulado o vencido.

Errores: las rutas inexistentes responden `404` y un body JSON mal formado responde `400`, siempre con la forma `{ "status": "error", "message": "..." }`.
