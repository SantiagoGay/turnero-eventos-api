import mongoose from 'mongoose';
import config from './env.config.js';

// Conexión centralizada a MongoDB. Si falla, el proceso termina:
// no tiene sentido levantar la API sin su persistencia.
export const connectDB = async () => {
    try {
        await mongoose.connect(config.mongoUrl);
        console.log(`Conectado a MongoDB (db: ${mongoose.connection.name})`);
    } catch (error) {
        console.error('Error al conectar con MongoDB:', error.message);
        process.exit(1);
    }
};

export default connectDB;
