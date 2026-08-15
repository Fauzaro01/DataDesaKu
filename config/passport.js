const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const bcrypt = require("bcryptjs");
const prisma = require("../lib/prisma");
const { AuthError } = require("../lib/errors");
const { updateLastLogin } = require("../lib/services/userService");

// Serialize user untuk session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserialize user dari session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        email: true,
        nama: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Local Strategy untuk login
passport.use(
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "password",
    },
    async (email, password, done) => {
      try {
        // Cari user berdasarkan email
        const user = await prisma.user.findUnique({
          where: { email: email.toLowerCase() },
        });

        if (!user) {
          return done(new AuthError("Email tidak ditemukan", 401, "USER_NOT_FOUND"));
        }

        if (!user.isActive) {
          return done(new AuthError("Akun tidak aktif", 403, "ACCOUNT_INACTIVE"));
        }

        // Verifikasi password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
          return done(new AuthError("Password salah", 401, "INVALID_PASSWORD"));
        }

        // Update last login
        await updateLastLogin(user.id);

        return done(null, {
          id: user.id,
          email: user.email,
          nama: user.nama,
          role: user.role,
          isActive: user.isActive,
        });
      } catch (error) {
        return done(error);
      }
    },
  ),
);

// Middleware untuk mengecek apakah user sudah login
const ensureAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) {
    return next();
  }
  req.flash("error", "Silakan login terlebih dahulu");
  res.redirect("/auth/login");
};

// Middleware untuk mengecek role admin
const ensureAdmin = (req, res, next) => {
  if (req.isAuthenticated() && req.user.role === "ADMIN") {
    return next();
  }
  req.flash("error", "Akses ditolak. Diperlukan role admin");
  res.redirect("/");
};

const ensureUser = (req, res, next) => {
  if (req.isAuthenticated() && req.user.role === "USER") {
    return next();
  }
  req.flash("error", "Akses ditolak. Diperlukan role user");
  res.redirect("/admin");
};
// Middleware untuk mengecek apakah user belum login (untuk halaman login/register)
const ensureGuest = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return next();
  }
  res.redirect("/dashboard");
};

module.exports = {
  passport,
  ensureAuthenticated,
  ensureAdmin,
  ensureUser,
  ensureGuest,
};
