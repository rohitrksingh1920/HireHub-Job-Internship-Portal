import { Router } from "express";
import crypto from "crypto";
import User from "../models/User.js";
import CandidateProfile from "../models/CandidateProfile.js";
import { protect, signToken } from "../middleware/auth.js";

const router = Router();

// ---------- Small helper functions used only in this file ----------

// Returns the names of required fields that are missing or empty
function getMissingFields(body, fields) {
  const missing = [];
  for (const field of fields) {
    const value = body[field];
    if (value === undefined || value === null || String(value).trim() === "") {
      missing.push(field);
    }
  }
  return missing;
}

// Trims text. Anything that is not text becomes an empty string.
function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// At least 8 characters, with at least one letter and one number
function isStrongPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}

const WEAK_PASSWORD_MESSAGE =
  "Password must be at least 8 characters and include a letter and a number";

// The reset token is saved as a hash, so a stolen database can not be used to reset passwords
function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// Sends the right error response for unexpected errors
function handleError(res, error) {
  if (error.name === "ValidationError") {
    const details = {};
    for (const field in error.errors) {
      details[field] = error.errors[field].message;
    }
    return res.status(400).json({ message: "Validation failed", details });
  }
  if (error.code === 11000) {
    return res
      .status(409)
      .json({ message: "An account with this email already exists" });
  }
  console.error(error);
  res.status(500).json({ message: "Server error" });
}

// ---------- Routes ----------

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const missing = getMissingFields(req.body, [
      "name",
      "email",
      "password",
      "role",
    ]);
    if (missing.length > 0) {
      return res.status(400).json({
        message: "Missing required field(s): " + missing.join(", "),
        details: { missing },
      });
    }

    const { email, password, role } = req.body;
    if (!isValidEmail(email)) {
      return res
        .status(400)
        .json({ message: "Please enter a valid email address" });
    }
    // Admin accounts can never be created from the website
    if (role !== "candidate" && role !== "employer") {
      return res
        .status(400)
        .json({ message: "Role must be candidate or employer" });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({ message: WEAK_PASSWORD_MESSAGE });
    }

    // The password is hashed automatically by the User model before saving
    const user = await User.create({
      name: cleanText(req.body.name),
      email,
      password,
      role,
    });

    if (role === "candidate") {
      await CandidateProfile.create({ user: user._id });
    }

    res.status(201).json({ token: signToken(user), user });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const missing = getMissingFields(req.body, ["email", "password"]);
    if (missing.length > 0) {
      return res.status(400).json({
        message: "Missing required field(s): " + missing.join(", "),
        details: { missing },
      });
    }
    if (
      typeof req.body.email !== "string" ||
      typeof req.body.password !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "Email and password must be text" });
    }

    // The password field is hidden by default, so we ask for it with +password
    const user = await User.findOne({
      email: req.body.email.toLowerCase(),
    }).select("+password");

    // Same message for "no such user" and "wrong password", so nobody can find out which emails exist
    if (!user || !(await user.matchPassword(req.body.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.status === "suspended") {
      return res
        .status(403)
        .json({ message: "Your account has been suspended" });
    }

    res.json({ token: signToken(user), user });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /api/auth/logout
// The token lives in the browser, so the frontend deletes it. The server only confirms.
router.post("/logout", protect, (req, res) => {
  res.json({ message: "Logged out" });
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => {
  res.json({ user: req.user });
});

// PATCH /api/auth/me  (change name)
router.patch("/me", protect, async (req, res) => {
  try {
    if (req.body.name !== undefined) {
      const name = cleanText(req.body.name);
      if (name.length < 2) {
        return res
          .status(400)
          .json({ message: "Name must be at least 2 characters" });
      }
      req.user.name = name;
    }
    await req.user.save();
    res.json({ user: req.user });
  } catch (error) {
    handleError(res, error);
  }
});

// PATCH /api/auth/password  (change password while logged in)
router.patch("/password", protect, async (req, res) => {
  try {
    const missing = getMissingFields(req.body, [
      "currentPassword",
      "newPassword",
    ]);
    if (missing.length > 0) {
      return res.status(400).json({
        message: "Missing required field(s): " + missing.join(", "),
        details: { missing },
      });
    }
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== "string") {
      return res.status(400).json({ message: "Passwords must be text" });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    if (!isStrongPassword(newPassword)) {
      return res.status(400).json({ message: WEAK_PASSWORD_MESSAGE });
    }

    user.password = newPassword;
    // Any password reset link that was requested earlier must stop working
    user.resetToken = undefined;
    user.resetExpires = undefined;
    await user.save();

    res.json({ message: "Password updated" });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /api/auth/forgot-password
// The reset token is NEVER sent in the response. There is no email service yet,
// so during development the reset link is printed in the server console instead.
router.post("/forgot-password", async (req, res) => {
  try {
    const missing = getMissingFields(req.body, ["email"]);
    if (missing.length > 0) {
      return res.status(400).json({
        message: "Missing required field(s): email",
        details: { missing },
      });
    }

    const user = await User.findOne({
      email: String(req.body.email).toLowerCase(),
    });

    if (user) {
      const rawToken = crypto.randomBytes(24).toString("hex");
      user.resetToken = hashToken(rawToken); // only the hash is saved
      user.resetExpires = new Date(Date.now() + 30 * 60 * 1000); // valid for 30 minutes
      await user.save();

      if (process.env.NODE_ENV === "production") {
        console.log(
          "Password reset requested for " +
            user.email +
            " (connect an email service to send the link)",
        );
      } else {
        const clientUrl = (
          process.env.CLIENT_URL || "http://localhost:5173"
        ).split(",")[0];
        console.log(
          "Password reset link for " +
            user.email +
            ": " +
            clientUrl +
            "/reset-password/" +
            rawToken,
        );
      }
    }

    // Same answer whether or not the email exists
    res.json({
      message: "If that email exists, a reset link has been generated.",
    });
  } catch (error) {
    handleError(res, error);
  }
});

// POST /api/auth/reset-password/:token
router.post("/reset-password/:token", async (req, res) => {
  try {
    const missing = getMissingFields(req.body, ["password"]);
    if (missing.length > 0) {
      return res.status(400).json({
        message: "Missing required field(s): password",
        details: { missing },
      });
    }
    if (!isStrongPassword(req.body.password)) {
      return res.status(400).json({ message: WEAK_PASSWORD_MESSAGE });
    }

    const user = await User.findOne({
      resetToken: hashToken(req.params.token),
      resetExpires: { $gt: new Date() },
    }).select("+resetToken +resetExpires");

    if (!user) {
      return res
        .status(400)
        .json({ message: "Reset link is invalid or has expired" });
    }

    user.password = req.body.password;
    // A reset link can be used only once
    user.resetToken = undefined;
    user.resetExpires = undefined;
    await user.save();

    res.json({ message: "Password reset. You can now log in." });
  } catch (error) {
    handleError(res, error);
  }
});

export default router;
