import { parseWith } from '../validations/parse.js';

// Middleware genérico de validación con Zod. Corta el flujo con 400 antes de
// llegar al controller (y por lo tanto antes de llegar a MongoDB).
// Reemplaza req.body por los datos ya parseados (strings recortados y campos
// desconocidos descartados).
export const validateBody = (schema) => (req, res, next) => {
    req.body = parseWith(schema, req.body);
    next();
};
