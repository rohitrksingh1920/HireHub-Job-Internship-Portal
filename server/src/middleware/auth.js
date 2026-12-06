import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Creates the login token (JWT) that is sent to the browser after login/register
export function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

// Reads the token from the header:  Authorization: Bearer <token>
function getTokenFromRequest(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7);
  }
  return null;
}

// Use on routes that need a logged-in user. It sets req.user.
export async function protect(req, res, next) {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    // Always load the user from the database, so deleted or suspended users are blocked immediately
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }
    if (user.status === "suspended") {
      return res
        .status(403)
        .json({ message: "Your account has been suspended" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
}

// Use after protect. Example: authorize('employer', 'admin') allows only those roles.
export function authorize(...allowedRoles) {
  return function (req, res, next) {
    if (!allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "You do not have permission to perform this action" });
    }
    next();
  };
}

// For public pages that look different when logged in (example: job details).
// It sets req.user if the token is valid; otherwise the visitor is simply treated as a guest.
export async function optionalAuth(req, res, next) {
  try {
    const token = getTokenFromRequest(req);
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.status === "active") {
        req.user = user;
      }
    }
  } catch (error) {
    // Bad or expired token: continue as a guest
  }
  next();
}
