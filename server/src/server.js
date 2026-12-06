// dotenv must be imported first, so the values in the .env file are ready before anything else runs
import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Stop early if the important settings are missing
    if (!process.env.MONGO_URI) {
      throw new Error(
        "MONGO_URI is not set. Copy .env.example to .env and fill it in.",
      );
    }
    if (
      !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.startsWith("change_me")
    ) {
      throw new Error(
        "JWT_SECRET is missing or still the example value. Set a long random secret in .env",
      );
    }

    await connectDB();

    app.listen(PORT, () => {
      console.log("API running on port " + PORT);
    });
  } catch (error) {
    console.error("Could not start the server:", error.message);
    process.exit(1);
  }
}

startServer();
