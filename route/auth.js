const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../lib/prisma");
const {
  passport,
  ensureGuest,
  ensureAuthenticated,
} = require("../config/passport");
const { authLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

// Halaman Register (GET)
router.get("/register", ensureGuest, (req, res) => {
  res.render("auth/register", {
    title: "Daftar Akun - DataDesaKu",
    messages: req.flash(),
  });
});

// Proses Register (POST)
router.post("/register", authLimiter, ensureGuest, async (req, res) => {
  try {
    const { nama, email, password, confirmPassword } = req.body;

    // Validasi input
    if (!nama || !email || !password || !confirmPassword) {
      req.flash("error", "Semua field harus diisi");
      return res.redirect("/auth/register");
    }

    if (password !== confirmPassword) {
      req.flash("error", "Konfirmasi password tidak cocok");
      return res.redirect("/auth/register");
    }

    if (password.length < 6) {
      req.flash("error", "Password minimal 6 karakter");
      return res.redirect("/auth/register");
    }

    // Cek apakah email sudah terdaftar
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      req.flash("error", "Email sudah terdaftar");
      return res.redirect("/auth/register");
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Simpan user baru
    const newUser = await prisma.user.create({
      data: {
        nama,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: "USER", // Default role adalah USER
      },
    });

    req.flash("success", "Registrasi berhasil! Silakan login");
    res.redirect("/auth/login");
  } catch (error) {
    console.error("Register error:", error);
    req.flash("error", "Terjadi kesalahan saat mendaftar");
    res.redirect("/auth/register");
  }
});

// Halaman Login (GET)
router.get("/login", ensureGuest, (req, res) => {
  res.render("auth/login", {
    title: "Login - DataDesaKu",
    messages: req.flash(),
  });
});

// Proses Login (POST)
router.post("/login", authLimiter, ensureGuest, (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) {
      console.error("Login error:", err);
      req.flash("error", "Terjadi kesalahan saat login");
      return res.redirect("/auth/login");
    }

    if (!user) {
      req.flash("error", info.message || "Login gagal");
      return res.redirect("/auth/login");
    }

    req.logIn(user, (err) => {
      if (err) {
        console.error("Session error:", err);
        req.flash("error", "Terjadi kesalahan saat login");
        return res.redirect("/auth/login");
      }

      req.flash("success", `Selamat datang, ${user.nama}!`);

      // Redirect berdasarkan role
      if (user.role === "ADMIN") {
        return res.redirect("/admin/");
      } else {
        return res.redirect("/dashboard");
      }
    });
  })(req, res, next);
});

// Logout
router.post("/logout", ensureAuthenticated, (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error("Logout error:", err);
      return res.redirect("/dashboard");
    }
    req.flash("success", "Berhasil logout");
    res.redirect("/");
  });
});

// Route untuk halaman lupa password - TODO: implement forgot-password flow
// router.get("/forgot-password", ensureGuest, (req, res) => {
//   res.render("auth/forgot-password", {
//     title: "Lupa Password - DataDesaKu",
//     messages: req.flash(),
//   });
// });

// Edit Profil (POST) - ganti nama & email
router.post("/profile/edit", ensureAuthenticated, async (req, res) => {
  try {
    const { nama, email } = req.body;

    if (!nama || !email) {
      req.flash("error", "Nama dan email wajib diisi");
      return res.redirect("/profile");
    }

    // Cek apakah email sudah dipakai user lain
    const existingUser = await prisma.user.findFirst({
      where: { email: email.toLowerCase(), NOT: { id: req.user.id } },
    });

    if (existingUser) {
      req.flash("error", "Email sudah digunakan oleh akun lain");
      return res.redirect("/profile");
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { nama, email: email.toLowerCase() },
    });

    req.flash("success", "Profil berhasil diperbarui");
    res.redirect("/profile");
  } catch (error) {
    console.error("Error updating profile:", error);
    req.flash("error", "Terjadi kesalahan saat memperbarui profil");
    res.redirect("/profile");
  }
});

// Ganti Password (POST)
router.post(
  "/profile/change-password",
  ensureAuthenticated,
  async (req, res) => {
    try {
      const { currentPassword, newPassword, confirmPassword } = req.body;

      if (!currentPassword || !newPassword || !confirmPassword) {
        req.flash("error", "Semua field password wajib diisi");
        return res.redirect("/profile");
      }

      if (newPassword.length < 6) {
        req.flash("error", "Password baru minimal 6 karakter");
        return res.redirect("/profile");
      }

      if (newPassword !== confirmPassword) {
        req.flash("error", "Konfirmasi password tidak cocok");
        return res.redirect("/profile");
      }

      // Ambil user lengkap dengan password hash
      const user = await prisma.user.findUnique({ where: { id: req.user.id } });

      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        req.flash("error", "Password saat ini tidak benar");
        return res.redirect("/profile");
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await prisma.user.update({
        where: { id: req.user.id },
        data: { password: hashedPassword },
      });

      req.flash("success", "Password berhasil diubah");
      res.redirect("/profile");
    } catch (error) {
      console.error("Error changing password:", error);
      req.flash("error", "Terjadi kesalahan saat mengubah password");
      res.redirect("/profile");
    }
  },
);
module.exports = router;
