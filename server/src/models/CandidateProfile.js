import mongoose from "mongoose";

const candidateProfileSchema = new mongoose.Schema(
  {
    // One profile per user (unique)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    headline: { type: String, trim: true, maxlength: 120, default: "" },
    phone: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    about: { type: String, trim: true, maxlength: 2000, default: "" },

    education: [
      {
        school: String,
        degree: String,
        field: String,
        startYear: Number,
        endYear: Number,
      },
    ],
    experience: [
      {
        company: String,
        title: String,
        from: String,
        to: String,
        description: String,
      },
    ],
    skills: [{ type: String, trim: true }],

    links: {
      github: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      portfolio: { type: String, default: "" },
    },

    resumeUrl: { type: String, default: "" }, // saved file name on the server
    resumeName: { type: String, default: "" }, // original file name shown to users
  },
  { timestamps: true },
);

export default mongoose.model("CandidateProfile", candidateProfileSchema);
