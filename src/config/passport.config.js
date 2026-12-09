import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import config from './env.config.js';
import { AUTH_COOKIE_NAME } from './auth.config.js';
import { sessionsService } from '../services/sessions.service.js';
import { usersService } from '../services/users.service.js';
import { parseWith } from '../validations/parse.js';
import { registerSchema, loginSchema } from '../validations/user.validation.js';
import { UnauthorizedError, NotFoundError } from '../utils/errors.js';

// Todas las estrategias de autenticación viven en este archivo. Para sumar un
// proveedor externo (Google, GitHub, etc.) se agrega su estrategia a la lista
// de abajo: app.js no cambia.

const localOptions = {
    usernameField: 'email',
    passwordField: 'password',
    passReqToCallback: true
};

// register: valida y normaliza los datos, verifica que el email no exista,
// hashea la contraseña y crea el usuario con rol "user" (el role del body se descarta).
const registerStrategy = new LocalStrategy(localOptions, async (req, email, password, done) => {
    try {
        const data = parseWith(registerSchema, req.body);
        const user = await sessionsService.register(data);
        return done(null, user);
    } catch (error) {
        // Datos inválidos (400) o email duplicado (409): los responde el manejador de errores
        return done(error);
    }
});

// login: verifica las credenciales con bcrypt. Sólo autentica: el JWT y la cookie
// los genera el controller.
const loginStrategy = new LocalStrategy(localOptions, async (req, email, password, done) => {
    try {
        const credentials = parseWith(loginSchema, req.body);
        const user = await sessionsService.login(credentials);
        return done(null, user);
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            return done(null, false, { message: error.message });
        }
        return done(error);
    }
});

// current: lee el JWT de la cookie currentUser, verifica la firma y el vencimiento,
// confirma que el usuario siga existiendo y deja { id, email, role } en req.user.
// El rol se toma de la base y no del token: si un admin cambia el rol de un usuario,
// el cambio rige desde la siguiente petición, sin esperar a que el JWT venza.
const cookieExtractor = (req) => req?.cookies?.[AUTH_COOKIE_NAME] ?? null;

const currentStrategy = new JwtStrategy(
    {
        jwtFromRequest: ExtractJwt.fromExtractors([cookieExtractor]),
        secretOrKey: config.jwtSecret
    },
    async (payload, done) => {
        try {
            const user = await usersService.getUserById(payload.id);
            return done(null, { id: String(user._id), email: user.email, role: user.role });
        } catch (error) {
            // Token válido de un usuario que ya no existe → sin sesión (401)
            if (error instanceof NotFoundError) return done(null, false);
            return done(error);
        }
    }
);

const strategies = {
    register: registerStrategy,
    login: loginStrategy,
    current: currentStrategy
    // google: new GoogleStrategy(...),  ← los providers externos se agregan acá
};

export const initializePassport = () => {
    for (const [name, strategy] of Object.entries(strategies)) {
        passport.use(name, strategy);
    }
};
