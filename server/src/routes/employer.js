import { Router } from "express";
import Job from "../models/Job.js";
import Application, { APP_STATUSES } from "../models/Application.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();

// GET /api/employer/stats  (employer dashboard numbers)
router.get("/stats", protect, authorize("employer"), async (req, res) => {
  try {
    // All jobs of this employer, except the ones an admin removed
    const jobs = await Job.find({
      postedBy: req.user._id,
      status: { $ne: "removed" },
    }).select("_id status");
    const jobIds = jobs.map((job) => job._id);

    let openRoles = 0;
    for (const job of jobs) {
      if (job.status === "published") {
        openRoles++;
      }
    }

    // How many applications are in each status (applied, shortlisted, ...)
    const byStatus = {};
    let applicants = 0;
    for (const status of APP_STATUSES) {
      const count = await Application.countDocuments({
        job: { $in: jobIds },
        status: status,
      });
      byStatus[status] = count;
      applicants += count;
    }

    // The 6 newest applications
    const recent = await Application.find({ job: { $in: jobIds } })
      .sort("-appliedAt")
      .limit(6)
      .populate("candidate", "name")
      .populate("job", "title");

    res.json({
      openRoles,
      totalJobs: jobs.length,
      applicants,
      byStatus,
      recent,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
