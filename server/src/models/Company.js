import mongoose from "mongoose";

const companySchema = new mongoose.Schema(
  {
    // One company per employer (unique)
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 3000, default: "" },
    website: { type: String, trim: true, default: "" },
    logo: { type: String, trim: true, default: "" },
    industry: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    size: { type: String, trim: true, default: "" },
    recruiterName: { type: String, trim: true, default: "" },
    recruiterPhone: { type: String, trim: true, default: "" },

    // An admin changes this to verified or rejected
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Company", companySchema);
