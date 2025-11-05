const express = require('express');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { passport, ensureGuest, ensureAuthenticated } = require('../config/passport');

const router = express.Router();
const prisma = new PrismaClient();

// Halaman Register (GET)
router.get('/register', ensureGuest, (req, res) => {
    res.render('auth/register', {
        title: 'Daftar Akun - DataDesaKu',
        messages: req.flash()
    });
});

// Proses Register (POST)
router.post('/register', ensureGuest, async (req, res) => {
    try {
        const { nama, email, password, confirmPassword } = req.body;

        // Validasi input
        if (!nama || !email || !password || !confirmPassword) {
            req.flash('error', 'Semua field harus diisi');
            return res.redirect('/auth/register');
        }

        if (password !== confirmPassword) {
            req.flash('error', 'Konfirmasi password tidak cocok');
            return res.redirect('/auth/register');
        }

        if (password.length < 6) {
            req.flash('error', 'Password minimal 6 karakter');
            return res.redirect('/auth/register');
        }

        // Cek apakah email sudah terdaftar
        const existingUser = await prisma.user.findUnique({
            where: { email: email.toLowerCase() }
        });

        if (existingUser) {
            req.flash('error', 'Email sudah terdaftar');
            return res.redirect('/auth/register');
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
                role: 'USER' // Default role adalah USER
            }
        });

        req.flash('success', 'Registrasi berhasil! Silakan login');
        res.redirect('/auth/login');

    } catch (error) {
        console.error('Register error:', error);
        req.flash('error', 'Terjadi kesalahan saat mendaftar');
        res.redirect('/auth/register');
    }
});

// Halaman Login (GET)
router.get('/login', ensureGuest, (req, res) => {
    res.render('auth/login', {
        title: 'Login - DataDesaKu',
        messages: req.flash()
    });
});

// Proses Login (POST)
router.post('/login', ensureGuest, (req, res, next) => {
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
                return res.redirect('/admin/dashboard');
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
        messages: req.flash()
    });
});

module.exports = router;