import mongoose from "mongoose";

// Connects to MongoDB. If the connection fails, this function throws an error,
// and the code that called it (server.js) decides what to do.
export async function connectDB(mongoUri = process.env.MONGO_URI) {
  // Ignore unknown fields in query filters (safer against odd or malicious queries)
  mongoose.set("strictQuery", true);

  await mongoose.connect(mongoUri);
  console.log("MongoDB connected to database:", mongoose.connection.name);
}
