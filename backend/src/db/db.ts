import mongoose from "mongoose";

let connectionPromise: Promise<typeof mongoose> | null = null;

async function connectToDB() {
  const uri = process.env.MONGO_DB_URI;

  if (!uri) {
    throw new Error("MONGO_DB_URI is not configured.");
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((connection) => {
        console.log("MongoDB Connected Successfully!");
        return connection;
      })
      .catch((error) => {
        connectionPromise = null;
        console.error("MongoDB connection failed:", error);
        throw error;
      });
  }

  return connectionPromise;
}

export default connectToDB;
