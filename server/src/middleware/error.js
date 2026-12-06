// Shared error handling for the whole app.
// The routes handle their own errors with try-catch. These two functions catch what is left:
// unknown URLs, invalid JSON in a request body, and a request body that is too large.

// Runs when no route matched the URL
export function notFound(req, res) {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Runs when an error reaches Express (for example a broken JSON body gives status 400)
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  if (status >= 500) {
    console.error(err);
    // In production the real error text is hidden from the user
    const message =
      process.env.NODE_ENV === "production"
        ? "Server error"
        : err.message || "Server error";
    return res.status(status).json({ message });
  }

  res.status(status).json({ message: err.message });
}
