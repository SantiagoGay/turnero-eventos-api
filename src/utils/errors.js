// Errores de negocio con su código HTTP. Los lanzan los services y los traduce
// a respuesta el manejador centralizado de errores (src/middlewares/error.middleware.js).
export class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.name = this.constructor.name;
        this.statusCode = statusCode;
    }
}

// El recurso pedido no existe → 404
export class NotFoundError extends AppError {
    constructor(message) {
        super(message, 404);
    }
}

// Los datos enviados no son válidos para la operación → 400
export class BadRequestError extends AppError {
    constructor(message) {
        super(message, 400);
    }
}

// Datos inválidos con el detalle de cada campo (lo usa la validación con Zod) → 400
export class ValidationError extends BadRequestError {
    constructor(message, errors = []) {
        super(message);
        this.errors = errors;
    }
}

// No hay sesión válida (sin token, token inválido o vencido, credenciales incorrectas) → 401
export class UnauthorizedError extends AppError {
    constructor(message = 'No autenticado') {
        super(message, 401);
    }
}

// Hay sesión, pero el rol o el usuario no tienen permiso para la acción → 403
export class ForbiddenError extends AppError {
    constructor(message = 'No tenés permisos para realizar esta acción') {
        super(message, 403);
    }
}

// La operación choca con el estado actual de los datos → 409
export class ConflictError extends AppError {
    constructor(message) {
        super(message, 409);
    }
}
