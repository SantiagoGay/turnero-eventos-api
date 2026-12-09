import passport from 'passport';

// Ejecuta una estrategia de Passport con un callback propio, para responder JSON
// con el formato de la API en lugar del texto plano que Passport envía por defecto.
// - error de la estrategia (400 de validación, 409 email duplicado, 500) → manejador de errores
// - autenticación fallida → status de la estrategia (400 si faltan campos) o 401
// - éxito → deja el usuario en req.user y sigue
// failureMessage fija el mensaje del 401 (por ejemplo "No autenticado" en current).
export const passportCall = (strategy, { failureMessage } = {}) => (req, res, next) => {
    const options = {
        session: false,
        // Si falta email o password, passport-local responde 400 con este mensaje
        badRequestMessage: 'Faltan campos obligatorios'
    };

    passport.authenticate(strategy, options, (err, user, info, status) => {
        if (err) return next(err);

        if (!user) {
            const code = typeof status === 'number' ? status : 401;
            const message = code === 401 && failureMessage
                ? failureMessage
                : info?.message ?? failureMessage ?? 'No autenticado';
            return res.status(code).json({ status: 'error', message });
        }

        req.user = user;
        next();
    })(req, res, next);
};
