import dotenv from 'dotenv';

dotenv.config({ quiet: true });

// Variables obligatorias: si falta alguna, la app no arranca (fail-fast)
const REQUIRED_VARS = ['MONGO_URL', 'JWT_SECRET'];

const missing = REQUIRED_VARS.filter((name) => !process.env[name] || process.env[name].trim() === '');
if (missing.length > 0) {
    console.error(`FATAL: faltan variables de entorno obligatorias: ${missing.join(', ')}.`);
    console.error('Copiá .env.example a .env y completá los valores.');
    process.exit(1);
}

// El puerto es configurable; si no se define se usa 8080
const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port <= 0) {
    console.error(`FATAL: PORT debe ser un número entero positivo (valor actual: "${process.env.PORT}").`);
    process.exit(1);
}

const config = {
    port,
    nodeEnv: process.env.NODE_ENV?.trim() || 'development',
    mongoUrl: process.env.MONGO_URL.trim(),
    jwtSecret: process.env.JWT_SECRET.trim(),
    // Formato de jsonwebtoken: "1h", "30m", "7d" o segundos
    jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '1h'
};

export default config;
