// Forma pública de un usuario: nunca incluye la contraseña (ni en texto plano ni hasheada)
export const toUserDTO = (user) => ({
    id: String(user._id),
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    role: user.role
});
