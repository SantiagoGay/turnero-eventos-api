// Middleware genérico de validación con Zod. Corta el flujo con 400 antes de
// llegar al controller (y por lo tanto antes de llegar a MongoDB).

export const formatIssues = (error) => error.issues.map((issue) => ({
    field: issue.path.join('.') || null,
    message: issue.message
}));

// Une los mensajes sin repetir (varios campos faltantes dan un solo "Faltan campos obligatorios")
export const summarizeIssues = (issues) => [...new Set(issues.map((i) => i.message))].join('; ');

// Valida req.body y lo reemplaza por los datos ya parseados (strings recortados,
// email normalizado y campos desconocidos —como role— descartados)
export const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        const errors = formatIssues(result.error);
        return res.status(400).json({ status: 'error', message: summarizeIssues(errors), errors });
    }
    req.body = result.data;
    next();
};
