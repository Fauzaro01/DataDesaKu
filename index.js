require('dotenv').config({quiet: true});
const express = require('express');
const logger = require('morgan');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const { passport, ensureUser } = require('./config/passport');

const app = express();

// Middleware setup
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(logger('dev'));
app.set('view engine', 'ejs');

// Session configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'datadesaku-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Set to true in production with HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Flash messages
app.use(flash());

// Global variables for templates
app.use((req, res, next) => {
    res.locals.user = req.user || null;
    res.locals.messages = req.flash();
    next();
});

// Routes
const authRoutes = require('./route/auth');
const pengajuanRoutes = require('./route/pengajuan');
const adminRoutes = require('./route/admin');

app.use('/auth', authRoutes);
app.use('/pengajuan', pengajuanRoutes);
app.use('/admin/pengajuan', adminRoutes);

// Protected routes
const { ensureAuthenticated, ensureAdmin } = require('./config/passport');

// Home page
app.get('/', (req, res) => {
    res.render('index', { 
        title: 'DataDesaKu - Sistem Pendataan Penduduk Desa',
        user: req.user 
    });
});

// Dashboard untuk user biasa
app.get('/dashboard', ensureAuthenticated, (req, res) => {
    res.render('dashboard/user', {
        title: 'Dashboard - DataDesaKu',
        user: req.user
    });
});

// Dashboard untuk admin
app.get('/admin', ensureAdmin, (req, res) => {
    res.render('dashboard/admin', {
        title: 'Admin Dashboard - DataDesaKu',
        user: req.user
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).render('error/404', {
        title: '404 - Halaman Tidak Ditemukan'
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error/500', {
        title: '500 - Server Error',
        error: process.env.NODE_ENV === 'production' ? {} : err
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`[🚀] DataDesaKu listening at http://localhost:${PORT}`);
    console.log(`[📱] Environment: ${process.env.NODE_ENV || 'development'}`);
});
