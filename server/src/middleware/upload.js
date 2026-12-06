import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { fileURLToPath } from "url";

// Resumes are saved in server/uploads/resumes
const currentFolder = path.dirname(fileURLToPath(import.meta.url));
export const RESUME_DIR = path.resolve(currentFolder, "../../uploads/resumes");
fs.mkdirSync(RESUME_DIR, { recursive: true });

// Save each file with a random name, so users can not guess or overwrite other files
const storage = multer.diskStorage({
  destination: RESUME_DIR,
  filename: function (req, file, cb) {
    cb(null, crypto.randomBytes(16).toString("hex") + ".pdf");
  },
});

// Accept only PDF files (both the file type and the .pdf ending must match)
function onlyPdf(req, file, cb) {
  const isPdfType = file.mimetype === "application/pdf";
  const hasPdfEnding = file.originalname.toLowerCase().endsWith(".pdf");

  if (isPdfType && hasPdfEnding) {
    return cb(null, true);
  }
  const error = new Error("Only PDF files are allowed");
  error.code = "ONLY_PDF";
  cb(error);
}

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: onlyPdf,
}).single("resume"); // the form field must be named "resume"

// Middleware for the resume upload route.
// On success it calls next(). On a bad file it sends the error response itself.
export function uploadResume(req, res, next) {
  upload(req, res, function (error) {
    if (!error) {
      return next();
    }
    if (error.code === "ONLY_PDF") {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Resume must be 2MB or smaller" });
    }
    if (error.code === "LIMIT_UNEXPECTED_FILE") {
      return res.status(400).json({ message: "Unexpected field" });
    }
    if (error instanceof multer.MulterError) {
      return res.status(400).json({ message: error.message });
    }
    console.error(error);
    res.status(500).json({ message: "Server error" });
  });
}
