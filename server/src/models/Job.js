import mongoose from "mongoose";

// The routes import these two lists to validate the job form
export const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Contract"];
export const WORK_MODES = ["On-site", "Remote", "Hybrid"];

const jobSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
      index: true,
    },
    postedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 8000 },
    type: { type: String, enum: JOB_TYPES, required: true },
    workMode: { type: String, enum: WORK_MODES, default: "On-site" },
    location: { type: String, required: true, trim: true },

    salaryMin: { type: Number, min: 0, default: 0 },
    salaryMax: { type: Number, min: 0, default: 0 },
    salaryNote: { type: String, trim: true, default: "" }, // for example "per month"

    skills: [{ type: String, trim: true }],
    experienceMin: { type: Number, min: 0, default: 0 }, // in years
    eligibility: { type: String, trim: true, default: "" },
    deadline: { type: Date, required: true },

    // removed = taken down by an admin
    status: {
      type: String,
      enum: ["draft", "published", "closed", "removed"],
      default: "published",
      index: true,
    },

    // Reports sent by candidates, reviewed by admin
    reports: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reason: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

// Text index (kept from the original; the current search uses regular expressions instead)
jobSchema.index({ title: "text", description: "text", skills: "text" });

export default mongoose.model("Job", jobSchema);
