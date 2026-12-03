const express = require('express');
const {
  passport,
  ensureGuest,
  ensureAuthenticated,
} = require('../config/passport');
const { authLimiter, userLimiter } = require('../middleware/rateLimiter');
const {
  registerValidation,
  loginValidation,
  profileEditValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  handleValidationErrors,
} = require('../middleware/validators');
const userService = require('../lib/services/userService');
const { ValidationError } = require('../lib/errors');

const router = express.Router();

// Halaman Register (GET)
router.get('/register', ensureGuest, (req, res) => {
  res.render('auth/register', {
    title: 'Daftar Akun - DataDesaKu',
    messages: req.flash(),
  });
});

// Proses Register (POST)
router.post('/register', authLimiter, ensureGuest, registerValidation, handleValidationErrors('/auth/register'), async (req, res) => {
  try {
    const { nama, email, password } = req.body;

    await userService.registerUser({ nama, email, password });

    req.flash('success', 'Registrasi berhasil! Silakan login');
    res.redirect('/auth/login');
  } catch (error) {
    console.error('Register error:', error);
    if (error.isOperational) {
      req.flash('error', error.message);
    } else {
      req.flash('error', 'Terjadi kesalahan saat mendaftar');
    }
    res.redirect('/auth/register');
  }
});

// Halaman Login (GET)
router.get('/login', ensureGuest, (req, res) => {
  res.render('auth/login', {
    title: 'Login - DataDesaKu',
    messages: req.flash(),
    showDemo: process.env.NODE_ENV !== 'production',
  });
});

// Proses Login (POST)
router.post('/login', authLimiter, ensureGuest, loginValidation, handleValidationErrors('/auth/login'), (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      console.error('Login error:', err);
      req.flash('error', 'Terjadi kesalahan saat login');
      return res.redirect('/auth/login');
    }

    if (!user) {
      req.flash('error', info.message || 'Login gagal');
      return res.redirect('/auth/login');
    }

    req.logIn(user, (err) => {
      if (err) {
        console.error('Session error:', err);
        req.flash('error', 'Terjadi kesalahan saat login');
        return res.redirect('/auth/login');
      }

      req.flash('success', `Selamat datang, ${user.nama}!`);

      // Redirect berdasarkan role
      if (user.role === 'ADMIN') {
        return res.redirect('/admin/');
      } else {
        return res.redirect('/dashboard');
      }
    });
  })(req, res, next);
});

// Logout
router.post('/logout', ensureAuthenticated, (req, res) => {
  req.logout((err) => {
    if (err) {
      console.error('Logout error:', err);
      return res.redirect('/dashboard');
    }
    req.flash('success', 'Berhasil logout');
    res.redirect('/');
  });
});

// Route untuk halaman lupa password (opsional)
router.get('/forgot-password', ensureGuest, (req, res) => {
  res.render('auth/forgot-password', {
    title: 'Lupa Password - DataDesaKu',
    messages: req.flash(),
  });
});

// Proses Lupa Password (POST)
router.post('/forgot-password', authLimiter, ensureGuest, forgotPasswordValidation, handleValidationErrors('/auth/forgot-password'), async (req, res) => {
  try {
    const { email } = req.body;

    const resetToken = await userService.requestPasswordReset(email);

    // Always show success message to prevent email enumeration
    if (!resetToken) {
      req.flash('success', 'Jika email terdaftar, link reset password akan dikirim');
      return res.redirect('/auth/forgot-password');
    }

    // Development: log reset URL to console (not in flash message to avoid XSS)
    if (process.env.NODE_ENV !== 'production') {
      const resetUrl = `${req.protocol}://${req.get('host')}/auth/reset-password/${resetToken}`;
      console.log(`[RESET] Reset URL: ${resetUrl}`);
      req.flash('success', 'Link reset password telah dikirim. Cek console untuk link (mode development).');
    } else {
      // Production: would send email
      req.flash('success', 'Jika email terdaftar, link reset password akan dikirim');
    }

    res.redirect('/auth/forgot-password');
  } catch (error) {
    console.error('Forgot password error:', error);
    req.flash('error', 'Terjadi kesalahan. Silakan coba lagi');
    res.redirect('/auth/forgot-password');
  }
});

// Halaman Reset Password (GET)
router.get('/reset-password/:token', ensureGuest, async (req, res) => {
  try {
    const { token } = req.params;

    const user = await userService.verifyResetToken(token);

    if (!user) {
      req.flash('error', 'Token reset password tidak valid atau sudah kadaluarsa');
      return res.redirect('/auth/forgot-password');
    }

    res.render('auth/reset-password', {
      title: 'Reset Password - DataDesaKu',
      token,
      messages: req.flash(),
    });
  } catch (error) {
    console.error('Reset password GET error:', error);
    req.flash('error', 'Terjadi kesalahan');
    res.redirect('/auth/forgot-password');
  }
});

// Proses Reset Password (POST)
router.post('/reset-password/:token', authLimiter, ensureGuest, resetPasswordValidation, handleValidationErrors(), async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword, confirmPassword } = req.body;

    await userService.resetPassword(token, newPassword);

    req.flash('success', 'Password berhasil diubah! Silakan login');
    res.redirect('/auth/login');
  } catch (error) {
    console.error('Reset password POST error:', error);
    if (error.isOperational) {
      req.flash('error', error.message);
    } else {
      req.flash('error', 'Terjadi kesalahan saat mereset password');
    }
    res.redirect(`/auth/reset-password/${req.params.token}`);
  }
});

// Edit Profil (POST) - ganti nama & email
router.post('/profile/edit', ensureAuthenticated, userLimiter, profileEditValidation, handleValidationErrors('/profile'), async (req, res) => {
  try {
    const { nama, email } = req.body;

    await userService.updateProfile(req.user.id, { nama, email });

    req.flash('success', 'Profil berhasil diperbarui');
    res.redirect('/profile');
  } catch (error) {
    console.error('Error updating profile:', error);
    if (error.isOperational) {
      req.flash('error', error.message);
    } else {
      req.flash('error', 'Terjadi kesalahan saat memperbarui profil');
    }
    res.redirect('/profile');
  }
});

// Ganti Password (POST)
router.post(
  '/profile/change-password',
  ensureAuthenticated,
  userLimiter,
  changePasswordValidation,
  handleValidationErrors('/profile'),
  async (req, res) => {
    try {
      const { currentPassword, newPassword, confirmPassword } = req.body;

      await userService.changePassword(req.user.id, { currentPassword, newPassword });

      req.flash('success', 'Password berhasil diubah');
      res.redirect('/profile');
    } catch (error) {
      console.error('Error changing password:', error);
      if (error.isOperational) {
        req.flash('error', error.message);
      } else {
        req.flash('error', 'Terjadi kesalahan saat mengubah password');
      }
      res.redirect('/profile');
    }
  },
);
module.exports = router;
