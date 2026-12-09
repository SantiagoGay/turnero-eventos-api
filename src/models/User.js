import mongoose from 'mongoose';
import { ALL_ROLES, ROLES } from '../config/roles.config.js';

const userSchema = new mongoose.Schema(
    {
        first_name: { type: String, required: true, trim: true },
        last_name: { type: String, required: true, trim: true },
        // unique crea un índice único en MongoDB: segunda barrera contra emails duplicados
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        // Siempre el hash de bcrypt, nunca la contraseña en texto plano
        password: { type: String, required: true },
        role: { type: String, enum: ALL_ROLES, default: ROLES.USER }
    },
    { timestamps: true }
);

export const UserModel = mongoose.model('users', userSchema);
