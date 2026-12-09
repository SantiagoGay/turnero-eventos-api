import bcrypt from 'bcrypt';

// Costo del hash: 10 rondas es el estándar recomendado (seguro y rápido de verificar)
const SALT_ROUNDS = 10;

// Devuelve el hash de una contraseña en texto plano
export const createHash = async (password) => await bcrypt.hash(password, SALT_ROUNDS);

// Compara una contraseña en texto plano con un hash guardado
export const isValidPassword = async (password, hash) => await bcrypt.compare(password, hash);
