// Roles del sistema. Se usan en el modelo User y en los middlewares de autorización:
// ninguna ruta escribe los roles "a mano".
export const ROLES = Object.freeze({
    USER: 'user',
    ORGANIZER: 'organizer',
    ADMIN: 'admin'
});

export const ALL_ROLES = Object.values(ROLES);

// Matriz de permisos: qué roles pueden realizar cada acción.
// Las rutas usan authorize(...PERMISSIONS.X) en lugar de listar roles sueltos.
// La propiedad de los eventos (organizer sólo sobre los suyos) se controla aparte,
// con el middleware authorizeEventOwner.
export const PERMISSIONS = Object.freeze({
    VIEW_PUBLISHED_EVENTS: ALL_ROLES,                          // además es público
    CREATE_EVENT: [ROLES.ORGANIZER, ROLES.ADMIN],
    MANAGE_OWN_EVENTS: [ROLES.ORGANIZER, ROLES.ADMIN],         // modificar / cancelar
    MANAGE_ANY_EVENT: [ROLES.ADMIN],
    VIEW_USERS: [ROLES.ADMIN],
    CHANGE_USER_ROLE: [ROLES.ADMIN]
});
