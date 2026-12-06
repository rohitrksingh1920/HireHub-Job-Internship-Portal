import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import CandidateProfile from "../models/CandidateProfile.js";
import Notification from "../models/Notification.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// Every admin route needs a logged in admin
router.use(protect, authorize("admin"));

// ---------- Small helper functions used only in this file ----------

// Makes user typed text safe to use inside a RegExp
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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

// ---------- Routes ----------

// GET /api/admin/stats  (numbers for the admin dashboard)
router.get("/stats", async (req, res) => {
  try {
    const users = await User.countDocuments();
    const candidates = await User.countDocuments({ role: "candidate" });
    const employers = await User.countDocuments({ role: "employer" });
    const companies = await Company.countDocuments();
    const pendingCompanies = await Company.countDocuments({
      verificationStatus: "pending",
    });
    const jobs = await Job.countDocuments({ status: "published" });
    const applications = await Application.countDocuments();
    // Jobs with at least one report, not counting removed jobs
    const reported = await Job.countDocuments({
      "reports.0": { $exists: true },
      status: { $ne: "removed" },
    });

    res.json({
      users,
      candidates,
      employers,
      companies,
      pendingCompanies,
      jobs,
      applications,
      reported,
    });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/admin/users  (list users: ?role=, ?q=, ?page=, 10 per page)
router.get("/users", async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = 10;

    const filter = {};
    // Only plain text is accepted for role, so things like ?role[$ne]=x can not change the query
    if (typeof req.query.role === "string" && req.query.role) {
      filter.role = req.query.role;
    }
    if (req.query.q) {
      const regex = new RegExp(escapeRegex(String(req.query.q)), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .sort("-createdAt")
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ users, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    sendError(res, error);
  }
});

// PATCH /api/admin/users/:id/status  (suspend or activate a user)
router.patch("/users/:id/status", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }
    if (!["active", "suspended"].includes(req.body.status)) {
      return res
        .status(400)
        .json({ message: "Status must be active or suspended" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role === "admin") {
      return res
        .status(400)
        .json({ message: "Admin accounts cannot be suspended" });
    }

    user.status = req.body.status;
    await user.save();
    res.json({ user });
  } catch (error) {
    sendError(res, error);
  }
});

// DELETE /api/admin/users/:id  (delete a user and everything that belongs to them)
router.delete("/users/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.role === "admin") {
      return res
        .status(400)
        .json({ message: "Admin accounts cannot be deleted" });
    }

    if (user.role === "employer") {
      // Delete the applications of their jobs, then the jobs, then the company
      const jobs = await Job.find({ postedBy: user._id }).select("_id");
      const jobIds = jobs.map((job) => job._id);
      await Application.deleteMany({ job: { $in: jobIds } });
      await Job.deleteMany({ postedBy: user._id });
      await Company.deleteMany({ owner: user._id });
    } else {
      // Candidate: delete their applications and profile
      await Application.deleteMany({ candidate: user._id });
      await CandidateProfile.deleteMany({ user: user._id });
    }

    await Notification.deleteMany({ user: user._id });
    await user.deleteOne();
    res.json({ message: "User and related data deleted" });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/admin/companies  (all companies, optional ?status=pending|verified|rejected)
router.get("/companies", async (req, res) => {
  try {
    const filter = {};
    // Only plain text is accepted for status, so things like ?status[$ne]=x can not change the query
    if (typeof req.query.status === "string" && req.query.status) {
      filter.verificationStatus = req.query.status;
    }

    const companies = await Company.find(filter)
      .sort("-createdAt")
      .populate("owner", "name email");
    res.json({ companies });
  } catch (error) {
    sendError(res, error);
  }
});

// PATCH /api/admin/companies/:id/verification  (verify or reject a company and tell its owner)
router.patch("/companies/:id/verification", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }
    const newStatus = req.body.status;
    if (!["pending", "verified", "rejected"].includes(newStatus)) {
      return res.status(400).json({ message: "Invalid verification status" });
    }

    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: newStatus },
      { new: true },
    );
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    await Notification.create({
      user: company.owner,
      message: `Your company "${company.name}" is now ${newStatus}`,
      link: "/employer/company",
    });
    res.json({ company });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/admin/reported-jobs  (jobs that candidates reported, not removed yet)
router.get("/reported-jobs", async (req, res) => {
  try {
    const jobs = await Job.find({
      "reports.0": { $exists: true },
      status: { $ne: "removed" },
    })
      .populate("company", "name")
      .populate("reports.user", "name")
      .sort("-updatedAt");
    res.json({ jobs });
  } catch (error) {
    sendError(res, error);
  }
});

// PATCH /api/admin/jobs/:id/remove  (remove a listing and tell the employer)
router.patch("/jobs/:id/remove", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { status: "removed" },
      { new: true },
    );
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    await Notification.create({
      user: job.postedBy,
      message: `Your listing "${job.title}" was removed by an admin`,
      link: "/employer/jobs",
    });
    res.json({ job });
  } catch (error) {
    sendError(res, error);
  }
});

// PATCH /api/admin/jobs/:id/dismiss-reports  (clear all reports of a job)
router.patch("/jobs/:id/dismiss-reports", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const job = await Job.findByIdAndUpdate(
      req.params.id,
      { reports: [] },
      { new: true },
    );
    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }
    res.json({ job });
  } catch (error) {
    sendError(res, error);
  }
});

export default router;
