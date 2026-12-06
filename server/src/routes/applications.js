import { Router } from "express";
import mongoose from "mongoose";
import Application, { APP_STATUSES } from "../models/Application.js";
import Job from "../models/Job.js";
import CandidateProfile from "../models/CandidateProfile.js";
import Notification from "../models/Notification.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// ---------- Small helper functions used only in this file ----------

// Trims text. Anything that is not text becomes an empty string.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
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

// Finds an application and checks that the job belongs to the logged in employer.
// Returns { app, job } or { error, code } so the route can send the right response.
async function findApplicationForEmployer(req) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return { error: "Invalid id", code: 400 };
  }
  const app = await Application.findById(req.params.id).populate(
    "candidate",
    "name email",
  );
  if (!app) {
    return { error: "Application not found", code: 404 };
  }
  const job = await Job.findById(app.job);
  if (!job || String(job.postedBy) !== String(req.user._id)) {
    return {
      error: "You can only manage applications for your own jobs",
      code: 403,
    };
  }
  return { app, job };
}

// ---------- Routes ----------

// GET /api/applications/mine  (candidate: my applications, optional ?status=)
router.get("/mine", protect, authorize("candidate"), async (req, res) => {
  try {
    const filter = { candidate: req.user._id };
    // Only plain text is accepted here, so things like ?status[$ne]=x can not change the query
    if (typeof req.query.status === "string" && req.query.status) {
      filter.status = req.query.status;
    }

    const applications = await Application.find(filter)
      .sort("-appliedAt")
      .populate({
        path: "job",
        select: "title type location workMode status deadline company",
        populate: { path: "company", select: "name logo" },
      });
    res.json({ applications });
  } catch (error) {
    sendError(res, error);
  }
});

// DELETE /api/applications/:id  (candidate: withdraw an application that is not reviewed yet)
router.delete("/:id", protect, authorize("candidate"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const app = await Application.findById(req.params.id);
    // Another candidate's application looks the same as a missing one
    if (!app || String(app.candidate) !== String(req.user._id)) {
      return res.status(404).json({ message: "Application not found" });
    }
    if (app.status !== "applied") {
      return res.status(400).json({
        message:
          "You can only withdraw an application that has not been reviewed yet",
      });
    }

    await app.deleteOne();
    res.json({ message: "Application withdrawn" });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/applications/:id  (candidate: own application, employer: application for own job)
router.get(
  "/:id",
  protect,
  authorize("employer", "candidate"),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid id" });
      }

      const app = await Application.findById(req.params.id)
        .populate("candidate", "name email")
        .populate("job", "title postedBy type location");
      if (!app) {
        return res.status(404).json({ message: "Application not found" });
      }

      if (req.user.role === "candidate") {
        if (
          !app.candidate ||
          String(app.candidate._id) !== String(req.user._id)
        ) {
          return res.status(404).json({ message: "Application not found" });
        }
        // The recruiter's notes are private
        const applicationData = app.toObject();
        delete applicationData.notes;
        return res.json({ application: applicationData });
      }

      // Employer: only for jobs they posted
      if (!app.job || String(app.job.postedBy) !== String(req.user._id)) {
        return res.status(403).json({ message: "Forbidden" });
      }
      const profile = app.candidate
        ? await CandidateProfile.findOne({ user: app.candidate._id })
        : null;
      res.json({ application: app, profile });
    } catch (error) {
      sendError(res, error);
    }
  },
);

// PATCH /api/applications/:id/status  (employer: change the status and tell the candidate)
router.patch(
  "/:id/status",
  protect,
  authorize("employer"),
  async (req, res) => {
    try {
      const newStatus = req.body.status;
      if (
        newStatus === undefined ||
        newStatus === null ||
        String(newStatus).trim() === ""
      ) {
        return res.status(400).json({
          message: "Missing required field(s): status",
          details: { missing: ["status"] },
        });
      }
      if (!APP_STATUSES.includes(newStatus)) {
        return res.status(400).json({
          message: `Status must be one of: ${APP_STATUSES.join(", ")}`,
        });
      }

      const found = await findApplicationForEmployer(req);
      if (found.error) {
        return res.status(found.code).json({ message: found.error });
      }
      const app = found.app;
      const job = found.job;

      // Only save and notify when the status really changes
      if (app.status !== newStatus) {
        app.status = newStatus;
        await app.save();
        await Notification.create({
          user: app.candidate._id,
          message: `Your application for "${job.title}" is now ${app.status}`,
          link: "/candidate/applications",
        });
      }
      res.json({ application: app });
    } catch (error) {
      sendError(res, error);
    }
  },
);

// POST /api/applications/:id/notes  (employer: add a private note)
router.post("/:id/notes", protect, authorize("employer"), async (req, res) => {
  try {
    const text = req.body.text;
    if (text === undefined || text === null || String(text).trim() === "") {
      return res.status(400).json({
        message: "Missing required field(s): text",
        details: { missing: ["text"] },
      });
    }

    const found = await findApplicationForEmployer(req);
    if (found.error) {
      return res.status(found.code).json({ message: found.error });
    }
    const app = found.app;

    app.notes.push({
      text: cleanText(text).slice(0, 1000),
      author: req.user._id,
    });
    await app.save();
    res.status(201).json({ application: app });
  } catch (error) {
    sendError(res, error);
  }
});

export default router;
