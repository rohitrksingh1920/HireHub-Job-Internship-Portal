import { Router } from "express";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import CandidateProfile from "../models/CandidateProfile.js";
import Application from "../models/Application.js";
import Job from "../models/Job.js";
import { protect, authorize } from "../middleware/auth.js";
import { uploadResume, RESUME_DIR } from "../middleware/upload.js";

const router = Router();

// ---------- Small helper functions used only in this file ----------

// Trims text. Anything that is not text becomes an empty string.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Accepts a list or a comma separated text ("React, Node") and returns a clean list
function toList(value) {
  let items = [];
  if (Array.isArray(value)) {
    items = value;
  } else if (typeof value === "string") {
    items = value.split(",");
  }
  return items.map(cleanText).filter((item) => item !== "");
}

// Only http:// and https:// links are allowed
function isValidUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (error) {
    return false;
  }
}

function sendError(res, error) {
  if (error.name === "ValidationError") {
    const details = {};
    for (const field in error.errors) {
      details[field] = error.errors[field].message;
    }
    return res.status(400).json({ message: "Validation failed", details });
  }
  console.error(error);
  res.status(500).json({ message: "Server error" });
}

// Deletes a file and ignores the error if it is already gone
function deleteFile(filePath) {
  try {
    fs.unlinkSync(filePath);
  } catch (error) {
    // nothing to delete
  }
}

// A real PDF file always starts with the text "%PDF-"
function startsWithPdfMarker(filePath) {
  const firstBytes = Buffer.alloc(5);
  const fileId = fs.openSync(filePath, "r");
  fs.readSync(fileId, firstBytes, 0, 5, 0);
  fs.closeSync(fileId);
  return firstBytes.toString() === "%PDF-";
}

// ---------- Routes ----------

// GET /api/profile  (candidate: see own profile)
router.get("/", protect, authorize("candidate"), async (req, res) => {
  try {
    let profile = await CandidateProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await CandidateProfile.create({ user: req.user._id });
    }
    res.json({ profile });
  } catch (error) {
    sendError(res, error);
  }
});

// PUT /api/profile  (candidate: save own profile)
router.put("/", protect, authorize("candidate"), async (req, res) => {
  try {
    const body = req.body;
    const links = body.links || {};

    // Check the three links first
    const githubLink = cleanText(links.github);
    const linkedinLink = cleanText(links.linkedin);
    const portfolioLink = cleanText(links.portfolio);
    if (githubLink && !isValidUrl(githubLink)) {
      return res
        .status(400)
        .json({ message: "GitHub link must be a valid http(s) URL" });
    }
    if (linkedinLink && !isValidUrl(linkedinLink)) {
      return res
        .status(400)
        .json({ message: "LinkedIn link must be a valid http(s) URL" });
    }
    if (portfolioLink && !isValidUrl(portfolioLink)) {
      return res
        .status(400)
        .json({ message: "Portfolio link must be a valid http(s) URL" });
    }

    const phone = cleanText(body.phone);
    if (phone && !/^[+\d][\d\s\-()]{6,19}$/.test(phone)) {
      return res.status(400).json({ message: "Phone number looks invalid" });
    }

    // Education: skip rows without a school name
    const education = [];
    if (Array.isArray(body.education)) {
      for (const item of body.education) {
        if (item && cleanText(item.school)) {
          education.push({
            school: cleanText(item.school),
            degree: cleanText(item.degree),
            field: cleanText(item.field),
            startYear: Number(item.startYear) || undefined,
            endYear: Number(item.endYear) || undefined,
          });
        }
      }
    }

    // Experience: skip rows without a company name
    const experience = [];
    if (Array.isArray(body.experience)) {
      for (const item of body.experience) {
        if (item && cleanText(item.company)) {
          experience.push({
            company: cleanText(item.company),
            title: cleanText(item.title),
            from: cleanText(item.from),
            to: cleanText(item.to),
            description: cleanText(item.description),
          });
        }
      }
    }

    // Only these fields can be changed here (resume fields can not be changed from this route).
    // findOneAndUpdate also creates the profile if it does not exist yet (upsert).
    const newValues = {
      headline: cleanText(body.headline),
      phone: phone,
      location: cleanText(body.location),
      about: cleanText(body.about),
      skills: toList(body.skills),
      education: education,
      experience: experience,
      links: {
        github: githubLink,
        linkedin: linkedinLink,
        portfolio: portfolioLink,
      },
    };

    const profile = await CandidateProfile.findOneAndUpdate(
      { user: req.user._id },
      newValues,
      {
        new: true, // return the updated profile
        upsert: true, // create it if missing
        runValidators: true, // check max lengths
      },
    );
    res.json({ profile });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/profile/resume  (candidate: upload a PDF resume, form field name "resume")
router.post(
  "/resume",
  protect,
  authorize("candidate"),
  uploadResume,
  async (req, res) => {
    try {
      if (!req.file) {
        return res
          .status(400)
          .json({ message: 'Attach a PDF file in the "resume" field' });
      }

      // Check the real file content, not only the name and type that the browser sent
      if (!startsWithPdfMarker(req.file.path)) {
        deleteFile(req.file.path);
        return res.status(400).json({ message: "File is not a valid PDF" });
      }

      const oldProfile = await CandidateProfile.findOne({ user: req.user._id });

      // The old file can be deleted only if no application is using it as its resume copy
      const oldFile = oldProfile ? oldProfile.resumeUrl : "";
      let canDeleteOldFile = false;
      if (oldFile) {
        const usedByApplication = await Application.exists({
          "resumeSnapshot.file": oldFile,
        });
        canDeleteOldFile = !usedByApplication;
      }

      let profile;
      try {
        profile = await CandidateProfile.findOneAndUpdate(
          { user: req.user._id },
          { resumeUrl: req.file.filename, resumeName: req.file.originalname },
          { new: true, upsert: true },
        );
      } catch (error) {
        deleteFile(req.file.path); // saving failed, so do not keep the new file
        throw error;
      }

      if (canDeleteOldFile) {
        deleteFile(path.join(RESUME_DIR, oldFile));
      }

      res.json({ profile });
    } catch (error) {
      sendError(res, error);
    }
  },
);

// GET /api/profile/resume-file/:file  (download a resume PDF)
// Allowed: the candidate who owns it, an admin, or an employer who received an application with this file.
router.get("/resume-file/:file", protect, async (req, res) => {
  try {
    const file = path.basename(req.params.file);
    // Only our own random file names are accepted (stops path tricks like ../../)
    if (!/^[a-f0-9]{32}\.pdf$/.test(file)) {
      return res.status(400).json({ message: "Invalid file" });
    }

    let allowed = false;

    if (req.user.role === "admin") {
      allowed = true;
    } else if (req.user.role === "candidate") {
      const ownProfile = await CandidateProfile.exists({
        user: req.user._id,
        resumeUrl: file,
      });
      allowed = !!ownProfile;
    } else if (req.user.role === "employer") {
      const applications = await Application.find({
        "resumeSnapshot.file": file,
      }).select("job");
      const jobIds = applications.map((application) => application.job);
      const ownJob = await Job.exists({
        _id: { $in: jobIds },
        postedBy: req.user._id,
      });
      allowed = !!ownJob;
    }

    if (!allowed) {
      return res
        .status(403)
        .json({ message: "You do not have access to this file" });
    }

    const fullPath = path.join(RESUME_DIR, file);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ message: "File not found" });
    }
    res.type("application/pdf").sendFile(fullPath);
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/profile/candidate/:userId  (employer or admin: view a candidate's profile)
// An employer can only see candidates who applied to one of the employer's own jobs.
router.get(
  "/candidate/:userId",
  protect,
  authorize("employer", "admin"),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.userId)) {
        return res.status(400).json({ message: "Invalid id" });
      }

      if (req.user.role === "employer") {
        const myJobs = await Job.find({ postedBy: req.user._id }).select("_id");
        const jobIds = myJobs.map((job) => job._id);
        const hasApplied = await Application.exists({
          candidate: req.params.userId,
          job: { $in: jobIds },
        });
        if (!hasApplied) {
          return res.status(403).json({
            message: "You can only view candidates who applied to your jobs",
          });
        }
      }

      const profile = await CandidateProfile.findOne({
        user: req.params.userId,
      }).populate("user", "name email");
      if (!profile) {
        return res.status(404).json({ message: "Profile not found" });
      }
      res.json({ profile });
    } catch (error) {
      sendError(res, error);
    }
  },
);

export default router;
