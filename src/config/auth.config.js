import config from './env.config.js';

// Cookie donde viaja el JWT
export const AUTH_COOKIE_NAME = 'currentUser';

// httpOnly: el JavaScript del navegador no puede leerla (protege contra XSS)
// sameSite 'lax': no se envía en peticiones cross-site "peligrosas" (mitiga CSRF)
// secure: sólo por HTTPS, y por eso sólo en producción
export const authCookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production',
    maxAge: 60 * 60 * 1000 // 1 hora (3600000 ms)
};

// Para borrar la cookie hay que repetir las mismas opciones, salvo maxAge
// eslint-disable-next-line no-unused-vars
const { maxAge, ...optionsWithoutMaxAge } = authCookieOptions;
export const clearAuthCookieOptions = optionsWithoutMaxAge;
