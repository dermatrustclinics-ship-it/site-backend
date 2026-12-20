import dns from "node:dns";
import mongoose from "mongoose";

// Fix Windows local DNS resolvers refusing Node.js SRV lookups for mongodb+srv://
dns.setServers(["8.8.8.8", "1.1.1.1"]);

let connectPromise: Promise<typeof mongoose> | null = null;

export async function connectToDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in backend/.env");
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }

  await connectPromise;
}
