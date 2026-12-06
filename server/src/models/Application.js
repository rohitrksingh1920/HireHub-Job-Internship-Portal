import mongoose from "mongoose";

// The routes import this list to validate status changes
export const APP_STATUSES = [
  "applied",
  "shortlisted",
  "interview",
  "rejected",
  "hired",
];

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // The resume file the candidate had at the time of applying
    resumeSnapshot: { file: String, name: String },

    coverLetter: { type: String, trim: true, maxlength: 3000, default: "" },
    status: { type: String, enum: APP_STATUSES, default: "applied" },

    // Private notes written by the employer
    notes: [
      {
        text: String,
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// A candidate can apply to the same job only once (the database enforces this)
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

export default mongoose.model("Application", applicationSchema);
