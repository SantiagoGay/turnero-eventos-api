import express from 'express';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import { initializePassport } from './config/passport.config.js';
import routes from './routes/index.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

// app.js sólo configura Express: middlewares globales, rutas y manejo de errores.
// El servidor se levanta en server.js (así los tests pueden usar la app sin abrir un puerto).
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Passport sin sesiones de servidor: la sesión vive en el JWT de la cookie.
// Las estrategias se registran en config/passport.config.js.
initializePassport();
app.use(passport.initialize());

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
