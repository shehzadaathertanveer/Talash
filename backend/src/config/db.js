import mongoose from 'mongoose';

export const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (!uri) throw new Error('MONGODB_URI is not defined');

  const conn = await mongoose.connect(uri);
  console.log(`[db] MongoDB connected → ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};
