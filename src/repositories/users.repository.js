import { usersDao } from '../dao/users.dao.js';

class UsersRepository {
    constructor(dao) {
        this.dao = dao;
    }

    async getByEmail(email) {
        return await this.dao.getByEmail(email);
    }

    async getById(id) {
        return await this.dao.getById(id);
    }

    async getAll() {
        return await this.dao.getAll();
    }

    async update(id, userData) {
        return await this.dao.update(id, userData);
    }

    async create(userData) {
        return await this.dao.create(userData);
    }
}

export const usersRepository = new UsersRepository(usersDao);
