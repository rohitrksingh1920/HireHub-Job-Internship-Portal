import { Router } from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { protect } from "../middleware/auth.js";

const router = Router();

// Every notification route needs a logged in user
router.use(protect);

function sendError(res, error) {
  console.error(error);
  res.status(500).json({ message: "Server error" });
}

// GET /api/notifications  (my latest 100 notifications and the unread count)
router.get("/", async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort("-createdAt")
      .limit(100);
    const unread = await Notification.countDocuments({
      user: req.user._id,
      readAt: null,
    });
    res.json({ notifications, unread });
  } catch (error) {
    sendError(res, error);
  }
});

// PATCH /api/notifications/read-all  (mark all of my notifications as read)
router.patch("/read-all", async (req, res) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, readAt: null },
      { readAt: new Date() },
    );
    res.json({ message: "All marked as read" });
  } catch (error) {
    sendError(res, error);
  }
});

// PATCH /api/notifications/:id/read  (mark one of my notifications as read)
router.patch("/:id/read", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    // The user is part of the search, so nobody can change another person's notification
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { readAt: new Date() },
      { new: true },
    );
    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }
    res.json({ notification });
  } catch (error) {
    sendError(res, error);
  }
});

// DELETE /api/notifications/:id  (delete one of my notifications)
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid id" });
    }

    const notification = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }
    res.json({ message: "Deleted" });
  } catch (error) {
    sendError(res, error);
  }
});

export default router;
