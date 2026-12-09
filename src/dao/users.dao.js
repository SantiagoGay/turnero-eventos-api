import mongoose from 'mongoose';
import { UserModel } from '../models/User.js';

class UsersDao {
    async getByEmail(email) {
        return await UserModel.findOne({ email }).lean();
    }

    async getById(id) {
        if (!mongoose.isValidObjectId(id)) return null;
        return await UserModel.findById(id).lean();
    }

    async getAll() {
        return await UserModel.find().sort({ createdAt: 1 }).lean();
    }

    async update(id, updateData) {
        if (!mongoose.isValidObjectId(id)) return null;
        return await UserModel.findByIdAndUpdate(id, updateData, { new: true, runValidators: true }).lean();
    }

    async create(userData) {
        const created = await UserModel.create(userData);
        return created.toObject();
    }
}

export const usersDao = new UsersDao();
