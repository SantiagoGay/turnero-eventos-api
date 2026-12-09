import mongoose from 'mongoose';

export const USER_ROLES = ['user', 'organizer', 'admin'];

const userSchema = new mongoose.Schema(
    {
        first_name: { type: String, required: true, trim: true },
        last_name: { type: String, required: true, trim: true },
        // unique crea un índice único en MongoDB: segunda barrera contra emails duplicados
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        // Siempre el hash de bcrypt, nunca la contraseña en texto plano
        password: { type: String, required: true },
        role: { type: String, enum: USER_ROLES, default: 'user' }
    },
    { timestamps: true }
);

export const UserModel = mongoose.model('users', userSchema);
