export function errorHandler(err, req, res, next) {
  console.error(
    `[API ERROR] ${req.method} ${req.originalUrl}`,
    err
  );

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    message: err.message || "Server error"
  });
}