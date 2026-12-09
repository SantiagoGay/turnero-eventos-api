import mongoose from 'mongoose';

// Campos mínimos de un usuario. El registro, el hash de la contraseña y los roles
// se implementan en las próximas entregas.
const userSchema = new mongoose.Schema(
    {
        first_name: { type: String, required: true, trim: true },
        last_name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        password: { type: String, required: true },
        role: { type: String, enum: ['user', 'organizer', 'admin'], default: 'user' }
    },
    { timestamps: true }
);

export const UserModel = mongoose.model('users', userSchema);
