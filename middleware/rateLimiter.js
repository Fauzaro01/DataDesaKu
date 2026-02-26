const rateLimit = require("express-rate-limit");

// Limiter untuk halaman login & register — cegah brute force
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 20,
  message: {
    status: 429,
    message:
      "Terlalu banyak percobaan login. Silakan coba lagi setelah 15 menit.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    // Jika request JSON (API), kirim JSON response
    if (req.accepts("json") && !req.accepts("html")) {
      return res.status(429).json(options.message);
    }
    // Jika request HTML (form), redirect dengan flash message
    req.flash(
      "error",
      "Terlalu banyak percobaan. Silakan coba lagi setelah 15 menit.",
    );
    res.redirect("back");
  },
});

// Limiter umum untuk seluruh API
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 menit
  max: 60,
  message: {
    success: false,
    message: "Terlalu banyak request. Silakan coba lagi setelah 1 menit.",
    code: "RATE_LIMIT_EXCEEDED",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limiter khusus untuk endpoint scan IoT (lebih longgar karena device)
const iotScanLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 menit
  max: 120, // Perangkat IoT bisa scan lebih sering
  message: {
    success: false,
    message: "Rate limit exceeded for IoT device.",
    code: "IOT_RATE_LIMIT_EXCEEDED",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { authLimiter, apiLimiter, iotScanLimiter };
