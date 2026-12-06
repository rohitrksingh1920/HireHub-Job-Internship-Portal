import { Router } from "express";
import mongoose from "mongoose";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// ---------- Small helper functions used only in this file ----------

// Trims text. Anything that is not text becomes an empty string.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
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
  // The database allows only one company per employer
  if (error.code === 11000) {
    return res
      .status(409)
      .json({ message: "You already have a company profile" });
  }
  console.error(error);
  res.status(500).json({ message: "Server error" });
}

// Checks the company form and returns the clean values to save.
// If something is wrong it returns { error: 'message' } instead.
function readCompanyForm(body) {
  if (
    body.name === undefined ||
    body.name === null ||
    String(body.name).trim() === ""
  ) {
    return {
      error: "Missing required field(s): name",
      details: { missing: ["name"] },
    };
  }

  const website = cleanText(body.website);
  const logo = cleanText(body.logo);
  if (website && !isValidUrl(website)) {
    return { error: "Website must be a valid http(s) URL" };
  }
  if (logo && !isValidUrl(logo)) {
    return { error: "Logo must be a valid http(s) image URL" };
  }

  // Only these fields are taken from the form. Fields like owner or verificationStatus are ignored.
  const values = {
    name: cleanText(body.name),
    description: cleanText(body.description),
    website: website,
    logo: logo,
    industry: cleanText(body.industry),
    location: cleanText(body.location),
    size: cleanText(body.size),
    recruiterName: cleanText(body.recruiterName),
    recruiterPhone: cleanText(body.recruiterPhone),
  };
  return { values };
}

// ---------- Routes ----------

// GET /api/companies/mine  (employer: see own company, or null if none yet)
router.get("/mine", protect, authorize("employer"), async (req, res) => {
  try {
    const company = await Company.findOne({ owner: req.user._id });
    res.json({ company });
  } catch (error) {
    sendError(res, error);
  }
});

// POST /api/companies  (employer: create the company, only one per employer)
router.post("/", protect, authorize("employer"), async (req, res) => {
  try {
    const alreadyHasCompany = await Company.exists({ owner: req.user._id });
    if (alreadyHasCompany) {
      return res
        .status(409)
        .json({ message: "You already have a company profile" });
    }

    const form = readCompanyForm(req.body);
    if (form.error) {
      return res
        .status(400)
        .json({ message: form.error, details: form.details });
    }

    // New companies start as "pending" until an admin verifies them
    const company = await Company.create({
      ...form.values,
      owner: req.user._id,
    });
    res.status(201).json({ company });
  } catch (error) {
    sendError(res, error);
  }
});

// PUT /api/companies/:id  (employer: update own company)
router.put("/:id", protect, authorize("employer"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }
    // Ownership check: an employer can only edit their own company
    if (String(company.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not your company" });
    }

    const form = readCompanyForm(req.body);
    if (form.error) {
      return res
        .status(400)
        .json({ message: form.error, details: form.details });
    }

    // verificationStatus is not in the form values, so an employer can not change it
    Object.assign(company, form.values);
    await company.save();
    res.json({ company });
  } catch (error) {
    sendError(res, error);
  }
});

// GET /api/companies/:id  (public: company page with its open jobs)
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    // The recruiter's phone number is private, so it is not sent
    const company = await Company.findById(req.params.id).select(
      "-recruiterPhone",
    );
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }

    // Only published jobs whose deadline has not passed, newest first
    const jobs = await Job.find({
      company: company._id,
      status: "published",
      deadline: { $gte: new Date() },
    }).sort("-createdAt");

    res.json({ company, jobs });
  } catch (error) {
    sendError(res, error);
  }
});

export default router;
