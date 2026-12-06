import { Router } from "express";
import mongoose from "mongoose";
import Job, { JOB_TYPES, WORK_MODES } from "../models/Job.js";
import Company from "../models/Company.js";
import Application from "../models/Application.js";
import CandidateProfile from "../models/CandidateProfile.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";

const router = Router();

// ---------- Small helper functions used only in this file ----------

// Trims text. Anything that is not text becomes an empty string.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

// Turns "react, node" or ["react", "node"] into ["react", "node"]
function toList(value) {
  if (Array.isArray(value)) {
    return value.map(cleanText).filter(Boolean);
  }
  if (typeof value === "string") {
    return value.split(",").map(cleanText).filter(Boolean);
  }
  return [];
}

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

// Checks the job form and returns the clean values to save.
// If something is wrong it returns { error: 'message' } instead.
// currentStatus is the status the job already has (only used when editing).
function readJobForm(body, currentStatus) {
  const missing = [];
  for (const field of [
    "title",
    "description",
    "type",
    "location",
    "deadline",
  ]) {
    if (
      body[field] === undefined ||
      body[field] === null ||
      String(body[field]).trim() === ""
    ) {
      missing.push(field);
    }
  }
  if (missing.length > 0) {
    return {
      error: `Missing required field(s): ${missing.join(", ")}`,
      details: { missing },
    };
  }

  if (!JOB_TYPES.includes(body.type)) {
    return { error: `Type must be one of: ${JOB_TYPES.join(", ")}` };
  }

  const workMode = body.workMode || "On-site";
  if (!WORK_MODES.includes(workMode)) {
    return { error: `Work mode must be one of: ${WORK_MODES.join(", ")}` };
  }

  const deadline = new Date(body.deadline);
  if (isNaN(deadline)) {
    return { error: "Deadline is not a valid date" };
  }

  const salaryMin = Number(body.salaryMin) || 0;
  const salaryMax = Number(body.salaryMax) || 0;
  if (salaryMin < 0 || salaryMax < 0 || (salaryMax && salaryMax < salaryMin)) {
    return { error: "Salary/stipend range is invalid" };
  }

  // Status: only draft, published or closed can be chosen.
  // If the form sends no valid status:
  //   - a new job is published (same as before)
  //   - an existing job KEEPS its current status (so a draft or closed job is not republished by accident)
  let status = currentStatus || "published";
  if (["draft", "published", "closed"].includes(body.status)) {
    status = body.status;
  }

  const values = {
    title: cleanText(body.title),
    description: cleanText(body.description),
    type: body.type,
    workMode: workMode,
    location: cleanText(body.location),
    salaryMin: salaryMin,
    salaryMax: salaryMax,
    salaryNote: cleanText(body.salaryNote),
    skills: toList(body.skills),
    experienceMin: Math.max(0, Number(body.experienceMin) || 0),
    eligibility: cleanText(body.eligibility),
    deadline: deadline,
    status: status,
  };
  return { values };
}

// Finds a job and checks that the logged in employer owns it.
// Returns { job } or { error, code } so the route can send the right response.
async function findOwnJob(req) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return { error: "Invalid id", code: 400 };
  }
  const job = await Job.findById(req.params.id);
  if (!job || job.status === "removed") {
    return { error: "Job not found", code: 404 };
  }
  if (String(job.postedBy) !== String(req.user._id)) {
    return { error: "You can only modify your own jobs", code: 403 };
  }
  return { job };
}

// ---------- Routes ----------

// GET /api/jobs  (public: search, filter, pagination)
router.get("/", async (req, res) => {
  try {
    const { q, type, location, workMode, skills, experience, category } =
      req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 9));

    // Only published jobs whose deadline has not passed
    const filter = { status: "published", deadline: { $gte: new Date() } };
    const andList = [];

    if (q) {
      const regex = new RegExp(escapeRegex(String(q)), "i");
      andList.push({
        $or: [{ title: regex }, { description: regex }, { skills: regex }],
      });
    }
    if (type) {
      filter.type = { $in: toList(type) };
    }
    if (workMode) {
      filter.workMode = { $in: toList(workMode) };
    }
    if (location) {
      filter.location = new RegExp(escapeRegex(String(location)), "i");
    }
    if (skills) {
      const skillRegexes = toList(skills).map(
        (s) => new RegExp("^" + escapeRegex(s) + "$", "i"),
      );
      filter.skills = { $in: skillRegexes };
    }
    if (experience !== undefined && experience !== "") {
      filter.experienceMin = { $lte: Number(experience) || 0 };
    }
    if (category) {
      const regex = new RegExp(escapeRegex(String(category)), "i");
      andList.push({ $or: [{ title: regex }, { skills: regex }] });
    }
    if (andList.length > 0) {
      filter.$and = andList;
    }

    const sort =
      req.query.sort === "deadline" ? { deadline: 1 } : { createdAt: -1 };

    const total = await Job.countDocuments(filter);
    const jobs = await Job.find(filter)
      .populate("company", "name logo location verificationStatus")
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ jobs, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/jobs/stats/public  (public: numbers for the home page)
router.get("/stats/public", async (req, res) => {
  try {
    const openJobs = { status: "published", deadline: { $gte: new Date() } };
    const jobs = await Job.countDocuments(openJobs);
    const companies = await Company.countDocuments();
    const internships = await Job.countDocuments({
      ...openJobs,
      type: "Internship",
    });
    res.json({ jobs, companies, internships });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/jobs/mine  (employer: own jobs with applicant counts)
router.get("/mine", protect, authorize("employer"), async (req, res) => {
  try {
    const jobs = await Job.find({
      postedBy: req.user._id,
      status: { $ne: "removed" },
    })
      .sort("-createdAt")
      .lean();

    const jobsWithCounts = [];
    for (const job of jobs) {
      const applicantCount = await Application.countDocuments({ job: job._id });
      jobsWithCounts.push({ ...job, applicantCount });
    }
    res.json({ jobs: jobsWithCounts });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/jobs/:id  (public: job details; drafts only for the owner)
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const job = await Job.findById(req.params.id).populate(
      "company",
      "-recruiterPhone",
    );
    if (!job || job.status === "removed") {
      return res.status(404).json({ message: "Job not found" });
    }

    // Drafts are only visible to the employer who posted them
    if (job.status === "draft") {
      const isOwner = req.user && String(req.user._id) === String(job.postedBy);
      if (!isOwner) {
        return res.status(404).json({ message: "Job not found" });
      }
    }

    // If a logged in user already applied, send that application too
    let application = null;
    if (req.user) {
      application = await Application.findOne({
        job: job._id,
        candidate: req.user._id,
      }).select("status appliedAt");
    }

    // The list of reports is private
    const jobData = job.toObject();
    delete jobData.reports;
    res.json({ job: jobData, application });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/jobs  (employer: create a job)
router.post("/", protect, authorize("employer"), async (req, res) => {
  try {
    const company = await Company.findOne({ owner: req.user._id });
    if (!company) {
      return res
        .status(400)
        .json({ message: "Create your company profile before posting a job" });
    }
    if (company.verificationStatus === "rejected") {
      return res.status(403).json({
        message: "Your company was rejected by an admin and cannot post jobs",
      });
    }

    const form = readJobForm(req.body);
    if (form.error) {
      return res
        .status(400)
        .json({ message: form.error, details: form.details });
    }

    const job = await Job.create({
      ...form.values,
      company: company._id,
      postedBy: req.user._id,
    });
    res.status(201).json({ job });
  } catch (error) {
    sendError(res, error);
  }
});

// PUT /api/jobs/:id  (employer: update own job)
router.put("/:id", protect, authorize("employer"), async (req, res) => {
  try {
    const found = await findOwnJob(req);
    if (found.error) {
      return res.status(found.code).json({ message: found.error });
    }
    const job = found.job;

    const form = readJobForm(req.body, job.status);
    if (form.error) {
      return res
        .status(400)
        .json({ message: form.error, details: form.details });
    }

    Object.assign(job, form.values);
    await job.save();
    res.json({ job });
  } catch (error) {
    sendError(res, error);
  }
});

// DELETE /api/jobs/:id  (employer: delete own job and its applications)
router.delete("/:id", protect, authorize("employer"), async (req, res) => {
  try {
    const found = await findOwnJob(req);
    if (found.error) {
      return res.status(found.code).json({ message: found.error });
    }
    const job = found.job;

    await Application.deleteMany({ job: job._id });
    await job.deleteOne();
    res.json({ message: "Job deleted" });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/jobs/:id/report  (candidate: report a listing to the admins)
router.post(
  "/:id/report",
  protect,
  authorize("candidate"),
  async (req, res) => {
    try {
      if (
        req.body.reason === undefined ||
        req.body.reason === null ||
        String(req.body.reason).trim() === ""
      ) {
        return res.status(400).json({
          message: "Missing required field(s): reason",
          details: { missing: ["reason"] },
        });
      }
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid id" });
      }

      const job = await Job.findById(req.params.id);
      if (!job || job.status === "removed") {
        return res.status(404).json({ message: "Job not found" });
      }

      // One report per candidate per job
      const alreadyReported = job.reports.some(
        (r) => String(r.user) === String(req.user._id),
      );
      if (alreadyReported) {
        return res
          .status(409)
          .json({ message: "You already reported this listing" });
      }

      job.reports.push({
        user: req.user._id,
        reason: cleanText(req.body.reason).slice(0, 500),
      });
      await job.save();

      // Tell every admin
      const admins = await User.find({ role: "admin" }).select("_id");
      for (const admin of admins) {
        await Notification.create({
          user: admin._id,
          message: `A listing was reported: "${job.title}"`,
          link: "/admin",
        });
      }

      res
        .status(201)
        .json({ message: "Thanks, an admin will review this listing." });
    } catch (error) {
      sendError(res, error);
    }
  },
);

// GET /api/jobs/:id/applications  (employer: applications for own job)
router.get(
  "/:id/applications",
  protect,
  authorize("employer"),
  async (req, res) => {
    try {
      const found = await findOwnJob(req);
      if (found.error) {
        return res.status(found.code).json({ message: found.error });
      }
      const job = found.job;

      const filter = { job: job._id };
      // Only plain text is accepted here, so things like ?status[$ne]=x can not change the query
      if (typeof req.query.status === "string" && req.query.status) {
        filter.status = req.query.status;
      }

      const applications = await Application.find(filter)
        .sort("-appliedAt")
        .populate("candidate", "name email");
      res.json({ job, applications });
    } catch (error) {
      sendError(res, error);
    }
  },
);

// POST /api/jobs/:id/apply  (candidate: apply with the resume saved in the profile)
router.post("/:id/apply", protect, authorize("candidate"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const job = await Job.findById(req.params.id);
    if (!job || job.status !== "published") {
      return res
        .status(400)
        .json({ message: "This job is not accepting applications" });
    }
    if (job.deadline < new Date()) {
      return res
        .status(400)
        .json({ message: "The application deadline has passed" });
    }

    const profile = await CandidateProfile.findOne({ user: req.user._id });
    if (!profile || !profile.resumeUrl) {
      return res.status(400).json({
        message: "Upload a PDF resume in your profile before applying",
      });
    }

    const alreadyApplied = await Application.exists({
      job: job._id,
      candidate: req.user._id,
    });
    if (alreadyApplied) {
      return res
        .status(409)
        .json({ message: "You have already applied to this job" });
    }

    // The resume file is remembered on the application, so replacing the profile resume later does not break it
    const application = await Application.create({
      job: job._id,
      candidate: req.user._id,
      resumeSnapshot: { file: profile.resumeUrl, name: profile.resumeName },
      coverLetter: cleanText(req.body.coverLetter).slice(0, 3000),
    });

    await Notification.create({
      user: job.postedBy,
      message: `${req.user.name} applied for "${job.title}"`,
      link: `/employer/jobs/${job._id}/applicants`,
    });

    res.status(201).json({ application });
  } catch (error) {
    // Two clicks at the same time: the database allows only one application per candidate and job
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "You have already applied to this job" });
    }
    sendError(res, error);
  }
});

export default router;
