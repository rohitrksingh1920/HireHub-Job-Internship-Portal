import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    message: { type: String, required: true },
    link: { type: String, default: "" },
    readAt: { type: Date, default: null }, // null = not read yet
  },
  { timestamps: true },
);

export default mongoose.model("Notification", notificationSchema);
