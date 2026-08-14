require("dotenv").config({ quiet: true });
const express = require("express");
const logger = require("morgan");
const path = require("path");
const session = require("express-session");
const flash = require("connect-flash");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const { passport, ensureUser } = require("./config/passport");
const prisma = require("./lib/prisma");
const http = require("http");
const { Server } = require("socket.io");

// ============================================
// Config Validation - Fail fast in production
// ============================================
if (process.env.NODE_ENV === "production") {
  const requiredEnv = ["DATABASE_URL", "SESSION_SECRET", "IOT_API_KEY"];
  const missing = requiredEnv.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(
      `[FATAL] Missing required environment variables: ${missing.join(", ")}`,
    );
    process.exit(1);
  }
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Make io accessible to routes
app.set("io", io);

// ============================================
// Security Middleware
// ============================================
app.use(
  helmet({
    contentSecurityPolicy: false, // Disable CSP for now (EJS inline scripts)
    crossOriginEmbedderPolicy: false, // Allow CDN resources
  }),
);
app.use(cookieParser());

// Middleware setup
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use(logger(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.set("view engine", "ejs");

// Session configuration
if (!process.env.SESSION_SECRET) {
  if (process.env.NODE_ENV === "production") {
    console.error("[FATAL] SESSION_SECRET must be set in production");
    process.exit(1);
  }
  console.warn(
    "[WARNING] SESSION_SECRET tidak diset di .env! Menggunakan default (tidak aman untuk production).",
  );
}
app.use(
  session({
    secret:
      process.env.SESSION_SECRET ||
      "datadesaku-dev-secret-key-not-for-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production", // true jika HTTPS di production
      httpOnly: true, // Cegah akses dari JavaScript client
      sameSite: "lax", // Proteksi CSRF
      maxAge: 24 * 60 * 60 * 1000, // 24 jam
    },
  }),
);

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Flash messages
app.use(flash());

// CSRF Protection
const { doubleCsrf } = require("csrf-csrf");
const {
  generateToken, // Creates a CSRF token
  validateRequest, // Returns a boolean for the request
  doubleCsrfProtection, // This is the middleware
} = doubleCsrf({
  getSecret: () => process.env.SESSION_SECRET || "datadesaku-csrf-secret",
  cookieName: "x-csrf-token",
  cookieOptions: {
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
  },
  size: 64,
  ignoredMethods: ["GET", "HEAD", "OPTIONS"],
});

// Apply CSRF protection to all non-API routes
app.use((req, res, next) => {
  // Skip CSRF for API routes (they use API key auth)
  if (req.path.startsWith("/api/")) {
    return next();
  }
  doubleCsrfProtection(req, res, next);
});

// Global variables for templates (including CSRF token)
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.messages = req.flash();
  res.locals.csrfToken = generateToken(req, res);
  next();
});

// Routes
const authRoutes = require("./route/auth");
const pengajuanRoutes = require("./route/pengajuan");
const adminRoutes = require("./route/admin");
const pendudukRoutes = require("./route/penduduk");
const apiRoutes = require("./route/api");
const infoDesaRoutes = require("./route/infoDesa");

app.use("/auth", authRoutes);
app.use("/api", apiRoutes);
app.use("/admin", adminRoutes);
app.use("/admin/penduduk", pendudukRoutes);
app.use("/admin/info-desa", infoDesaRoutes);
app.use("/pengajuan", pengajuanRoutes);

// Protected routes
const { ensureAuthenticated, ensureAdmin } = require("./config/passport");

// Home page
app.get("/", (req, res) => {
  res.render("index");
});

// Dashboard untuk user biasa
app.get("/dashboard", ensureAuthenticated, (req, res) => {
  res.render("dashboard/user", {
    title: "Dashboard - DataDesaKu",
    user: req.user,
  });
});

// Profile user
app.get("/profile", ensureAuthenticated, async (req, res) => {
  try {
    // Ambil data user lengkap dengan relasi penduduk
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        penduduk: true, // Include data penduduk jika sudah terverifikasi
        pengajuanPenduduk: {
          orderBy: { createdAt: "desc" },
          take: 1, // Ambil pengajuan terakhir
        },
      },
    });

    if (!user) {
      req.flash("error", "User tidak ditemukan");
      return res.redirect("/dashboard");
    }

    res.render("profile", {
      title: "Profil Saya - DataDesaKu",
      user: user,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error loading profile:", error);
    req.flash("error", "Terjadi kesalahan saat memuat profil");
    res.redirect("/dashboard");
  }
});

// Dashboard untuk admin
app.get("/admin", ensureAdmin, async (req, res) => {
  try {
    // Ambil statistik dari database
    const totalPenduduk = await prisma.penduduk.count();
    const pengajuanPending = await prisma.pengajuanPenduduk.count({
      where: { status: "PENDING" },
    });
    const pengajuanDisetujui = await prisma.pengajuanPenduduk.count({
      where: { status: "DISETUJUI" },
    });
    const pendudukDenganKartu = await prisma.penduduk.count({
      where: { uidKartu: { not: null } },
    });

    res.render("dashboard/admin", {
      title: "Admin Dashboard - DataDesaKu",
      user: req.user,
      stats: {
        totalPenduduk,
        pengajuanPending,
        pengajuanDisetujui,
        pendudukDenganKartu,
      },
    });
  } catch (error) {
    console.error("Error loading admin dashboard:", error);
    res.render("dashboard/admin", {
      title: "Admin Dashboard - DataDesaKu",
      user: req.user,
      stats: {
        totalPenduduk: 0,
        pengajuanPending: 0,
        pengajuanDisetujui: 0,
        pendudukDenganKartu: 0,
      },
    });
  }
});

app.get("/penduduk", async (req, res) => {
  try {
    const { search, page = 1, agama, jenisKelamin, pekerjaan } = req.query;
    const limit = 12; // Menampilkan dalam bentuk card grid
    const offset = (page - 1) * limit;

    // Build query conditions
    const where = {};

    // Search query
    if (search) {
      where.OR = [
        { nama: { contains: search } },
        { alamat: { contains: search } },
        { pekerjaan: { contains: search } },
      ];
    }

    // Filter conditions
    if (agama && agama !== "all") {
      where.agama = agama;
    }
    if (jenisKelamin && jenisKelamin !== "all") {
      where.jenisKelamin = jenisKelamin;
    }
    if (pekerjaan && pekerjaan !== "all") {
      where.pekerjaan = { contains: pekerjaan };
    }

    // Get data penduduk dengan informasi terbatas (tanpa data sensitif)
    const [penduduk, total] = await Promise.all([
      prisma.penduduk.findMany({
        where,
        select: {
          id: true,
          nama: true,
          // NIK disembunyikan untuk privasi
          alamat: true, // Alamat disederhanakan di view
          jenisKelamin: true,
          agama: true,
          pekerjaan: true,
          // Data keluarga dan nomor telepon disembunyikan
          createdAt: true,
        },
        orderBy: {
          nama: "asc", // Urutkan berdasarkan nama A-Z
        },
        skip: offset,
        take: limit,
      }),
      prisma.penduduk.count({ where }),
    ]);

    // Get statistics untuk ditampilkan
    const stats = await prisma.penduduk.groupBy({
      by: ["agama"],
      _count: { agama: true },
    });

    const agamaStats = stats.reduce((acc, item) => {
      acc[item.agama] = item._count.agama;
      return acc;
    }, {});

    // Get unique values untuk filter
    const [agamaList, pekerjaanList] = await Promise.all([
      prisma.penduduk.groupBy({ by: ["agama"] }),
      prisma.penduduk.groupBy({ by: ["pekerjaan"] }),
    ]);

    const totalPages = Math.ceil(total / limit);

    res.render("penduduk", {
      title: "Data Penduduk Desa - DataDesaKu",
      user: req.user || null,
      penduduk,
      search: search || "",
      filters: {
        agama: agama || "all",
        jenisKelamin: jenisKelamin || "all",
        pekerjaan: pekerjaan || "all",
      },
      agamaList: agamaList.map((a) => a.agama),
      pekerjaanList: pekerjaanList.map((p) => p.pekerjaan),
      agamaStats,
      currentPage: parseInt(page),
      totalPages,
      total,
      messages: req.flash(),
    });
  } catch (error) {
    console.error("Error fetching public penduduk data:", error);
    res.render("penduduk", {
      title: "Data Penduduk Desa - DataDesaKu",
      user: req.user || null,
      penduduk: [],
      search: "",
      filters: { agama: "all", jenisKelamin: "all", pekerjaan: "all" },
      agamaList: [],
      pekerjaanList: [],
      agamaStats: {},
      currentPage: 1,
      totalPages: 1,
      total: 0,
      messages: [{ error: ["Terjadi kesalahan saat memuat data"] }],
    });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).render("error/404", {
    title: "404 - Halaman Tidak Ditemukan",
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render("error/500", {
    title: "500 - Server Error",
    error: process.env.NODE_ENV === "production" ? {} : err,
  });
});

const PORT = process.env.PORT || 3000;

// Socket.IO connection handling
io.on("connection", (socket) => {
  console.log(`[WebSocket] Client connected: ${socket.id}`);

  // Join admin rooms
  socket.on("join-admin-scan", () => {
    socket.join("admin-scan");
    console.log(`[WebSocket] Client ${socket.id} joined admin-scan room`);
  });

  socket.on("join-admin-kartu", () => {
    socket.join("admin-kartu");
    console.log(`[WebSocket] Client ${socket.id} joined admin-kartu room`);
  });

  socket.on("disconnect", () => {
    console.log(`[WebSocket] Client disconnected: ${socket.id}`);
  });
});

server.listen(PORT, () => {
  console.log(`[🚀] DataDesaKu listening at http://localhost:${PORT}`);
  console.log(`[📱] Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`[🔌] WebSocket server ready`);
});

// ============================================
// Graceful Shutdown
// ============================================
const gracefulShutdown = (signal) => {
  console.log(`\n[${signal}] Graceful shutdown initiated...`);
  io.close();
  server.close(() => {
    console.log("[✓] HTTP server closed");
    prisma.$disconnect().then(() => {
      console.log("[✓] Database connection closed");
      process.exit(0);
    });
  });
  // Force shutdown after 10s
  setTimeout(() => {
    console.error("[!] Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("unhandledRejection", (reason, promise) => {
  console.error("[ERROR] Unhandled Rejection at:", promise, "reason:", reason);
});
