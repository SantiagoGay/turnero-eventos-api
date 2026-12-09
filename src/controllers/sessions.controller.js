const notImplemented = (res, feature) => res.status(501).json({
    status: 'error',
    message: `${feature} todavía no está disponible`
});

export const register = (req, res) => notImplemented(res, 'El registro de usuarios');

export const login = (req, res) => notImplemented(res, 'El login');
