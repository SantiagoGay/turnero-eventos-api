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

**Esta rama: `pre-entrega-4`.**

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

El `.env` no se sube al repositorio (está en `.gitignore`); `.env.example` documenta las claves sin valores reales. Si falta `MONGO_URL` o `JWT_SECRET` la app no arranca y avisa qué variable falta.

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
├── config/                 # variables de entorno, MongoDB, cookie de sesión y passport.config.js (estrategias)
├── routes/                 # index.js monta health, events y sessions bajo /api
├── controllers/            # coordinan request/response
├── services/               # lógica de negocio
├── repositories/           # acceso a datos que consumen los services
├── dao/                    # único lugar donde se usan los modelos de Mongoose
├── dto/                    # user.dto.js: forma pública del usuario (sin password)
├── models/                 # User.js y Event.js
├── middlewares/            # passport.middleware.js (passportCall), auth.middleware.js (estrategia current), errores
├── validations/            # schemas de Zod (registro y login) y parseWith
└── utils/                  # hash.js (bcrypt), jwt.js (firmar JWT) y errores de negocio
tests/                      # tests de punta a punta
```

Flujo de una petición: `route → controller → service → repository → DAO → model`.

## Rutas disponibles

| Método | Ruta | Acceso | Descripción |
|--------|------|--------|-------------|
| GET | `/api/health` | Público | Estado del servidor |
| GET | `/api/events` | Público | Lista los eventos |
| POST | `/api/sessions/register` | Público | Registra un usuario con rol `user` |
| POST | `/api/sessions/login` | Público | Valida credenciales y guarda el JWT en la cookie `currentUser` |
| GET | `/api/sessions/current` | Requiere sesión | Devuelve `{ id, email, role }` del usuario autenticado |
| POST | `/api/sessions/logout` | Público | Borra la cookie de sesión |

### `GET /api/health`

```json
200 { "status": "ok", "message": "Servidor activo" }
```

### `GET /api/events`

```json
200 { "status": "success", "payload": [] }
```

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
| `current` | `passport-jwt` | `GET /api/sessions/current` | Lee el JWT de la cookie `currentUser`, verifica firma y vencimiento y deja `{ id, email, role }` en `req.user` |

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
