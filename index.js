require('dotenv').config({ quiet: true });
const express = require('express');
const path = require('path');
const session = require('express-session');
const flash = require('connect-flash');
const { passport } = require('./config/passport');
const prisma = require('./lib/prisma');
const http = require('http');
const { Server } = require('socket.io');
const { cookieParser, generateToken, doubleCsrfProtection } = require('./middleware/csrfProtection');
const errorHandler = require('./middleware/errorHandler');
const { requestLogger, logger } = require('./lib/logger');
const NodeCache = require('node-cache');
const filterCache = new NodeCache({ stdTTL: 300 }); // 5 minutes

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Make io accessible to routes
app.set('io', io);
app.set('logger', logger);

// Middleware setup
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// Session configuration (must be before CSRF middleware for req.sessionID)
if (!process.env.SESSION_SECRET) {
  console.warn(
    '[WARNING] SESSION_SECRET tidak diset di .env! Menggunakan default (tidak aman untuk production).',
  );
}
const sessionMiddleware = session({
    secret:
      process.env.SESSION_SECRET ||
      'datadesaku-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production', // true jika HTTPS di production
      httpOnly: true, // Cegah akses dari JavaScript client
      sameSite: 'lax', // Cegah CSRF via cross-site request
      maxAge: 24 * 60 * 60 * 1000, // 24 jam
    },
  });

app.use(sessionMiddleware);

// Skip CSRF for IoT API-key endpoints
app.use((req, res, next) => {
  if (req.path === '/api/kartu/scan') {
    return next();
  }
  return doubleCsrfProtection(req, res, next);
});
app.use(express.static(path.join(__dirname, 'public')));
// Custom request logger with request ID
app.use(requestLogger);
app.set('view engine', 'ejs');

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Flash messages
app.use(flash());

// Global variables for templates
app.use((req, res, next) => {
  res.locals.user = req.user || null;
  res.locals.messages = req.flash();
  res.locals.csrfToken = generateToken(req, res);
  next();
});

// Routes
const authRoutes = require('./route/auth');
const pengajuanRoutes = require('./route/pengajuan');
const adminRoutes = require('./route/admin');
const pendudukRoutes = require('./route/penduduk');
const apiRoutes = require('./route/api');
const infoDesaRoutes = require('./route/infoDesa');
const exportRoutes = require('./route/export');
const swaggerRoutes = require('./route/swagger');
const dashboardRoutes = require('./route/dashboard');
const searchRoutes = require('./route/search');
const auditRoutes = require('./route/audit');

app.use('/auth', authRoutes);
app.use('/api-docs', swaggerRoutes);
app.use('/api', apiRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/audit', auditRoutes);
app.use('/admin', adminRoutes);
app.use('/admin/penduduk', pendudukRoutes);
app.use('/admin/info-desa', infoDesaRoutes);
app.use('/admin/export', exportRoutes);
app.use('/pengajuan', pengajuanRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Protected routes
const { ensureAuthenticated, ensureAdmin } = require('./config/passport');

// Home page
app.get('/', async (req, res) => {
  try {
    const totalPenduduk = await prisma.penduduk.count({ where: { deletedAt: null } });
    const infoDesa = await prisma.infoDesa.findFirst();
    res.render('index', {
      totalPenduduk,
      infoDesa,
    });
  } catch (error) {
    res.render('index', { totalPenduduk: 0, infoDesa: null });
  }
});

// Tentang Desa page
app.get('/tentang-desa', async (req, res) => {
  try {
    const infoDesa = await prisma.infoDesa.findFirst();
    res.render('tentang-desa', {
      title: 'Tentang Desa - DataDesaKu',
      user: req.user || null,
      infoDesa,
    });
  } catch (error) {
    console.error('Error loading tentang desa:', error);
    res.render('tentang-desa', {
      title: 'Tentang Desa - DataDesaKu',
      user: req.user || null,
      infoDesa: null,
    });
  }
});

// Dashboard untuk user biasa
app.get('/dashboard', ensureAuthenticated, (req, res) => {
  res.render('dashboard/user', {
    title: 'Dashboard - DataDesaKu',
    user: req.user,
  });
});

// Profile user
app.get('/profile', ensureAuthenticated, async (req, res) => {
  try {
    // Ambil data user lengkap dengan relasi penduduk
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        penduduk: true, // Include data penduduk jika sudah terverifikasi
        pengajuanPenduduk: {
          orderBy: { createdAt: 'desc' },
          take: 1, // Ambil pengajuan terakhir
        },
      },
    });

    if (!user) {
      req.flash('error', 'User tidak ditemukan');
      return res.redirect('/dashboard');
    }

    res.render('profile', {
      title: 'Profil Saya - DataDesaKu',
      user: user,
      messages: req.flash(),
    });
  } catch (error) {
    console.error('Error loading profile:', error);
    req.flash('error', 'Terjadi kesalahan saat memuat profil');
    res.redirect('/dashboard');
  }
});

// Dashboard untuk admin
app.get('/admin', ensureAdmin, async (req, res) => {
  try {
    // Ambil statistik dari database
    const totalPenduduk = await prisma.penduduk.count({ where: { deletedAt: null } });
    const pengajuanPending = await prisma.pengajuanPenduduk.count({
      where: { status: 'PENDING' },
    });
    const pengajuanDisetujui = await prisma.pengajuanPenduduk.count({
      where: { status: 'DISETUJUI' },
    });
    const pendudukDenganKartu = await prisma.penduduk.count({
      where: { uidKartu: { not: null }, deletedAt: null },
    });

    res.render('dashboard/admin', {
      title: 'Admin Dashboard - DataDesaKu',
      user: req.user,
      stats: {
        totalPenduduk,
        pengajuanPending,
        pengajuanDisetujui,
        pendudukDenganKartu,
      },
    });
  } catch (error) {
    console.error('Error loading admin dashboard:', error);
    res.render('dashboard/admin', {
      title: 'Admin Dashboard - DataDesaKu',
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

app.get('/penduduk', async (req, res) => {
  try {
    const { search, page = 1, agama, jenisKelamin, pekerjaan, statusPerkawinan, sort, umurMin, umurMax } = req.query;
    const limit = 12; // Menampilkan dalam bentuk card grid
    const offset = (page - 1) * limit;

    // Build query conditions
    const where = { deletedAt: null };

    // Search query
    if (search) {
      where.OR = [
        { nama: { contains: search } },
        { alamat: { contains: search } },
        { pekerjaan: { contains: search } },
      ];
    }

    // Filter conditions
    if (agama && agama !== 'all') {
      where.agama = agama;
    }
    if (jenisKelamin && jenisKelamin !== 'all') {
      where.jenisKelamin = jenisKelamin;
    }
    if (pekerjaan && pekerjaan !== 'all') {
      where.pekerjaan = { contains: pekerjaan };
    }
    if (statusPerkawinan && statusPerkawinan !== 'all') {
      where.statusPerkawinan = statusPerkawinan;
    }

    // Age range filter
    if (umurMin || umurMax) {
      const now = new Date();
      const maxDate = umurMin ? new Date(now.getFullYear() - parseInt(umurMin), now.getMonth(), now.getDate()) : undefined;
      const minDate = umurMax ? new Date(now.getFullYear() - parseInt(umurMax) - 1, now.getMonth(), now.getDate() + 1) : undefined;
      where.tanggalLahir = {};
      if (maxDate) where.tanggalLahir.lte = maxDate;
      if (minDate) where.tanggalLahir.gte = minDate;
    }

    // Sort order
    let orderBy = { nama: 'asc' };
    if (sort === 'nama_desc') orderBy = { nama: 'desc' };
    else if (sort === 'newest') orderBy = { createdAt: 'desc' };
    else if (sort === 'oldest') orderBy = { createdAt: 'asc' };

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
        orderBy,
        skip: offset,
        take: limit,
      }),
      prisma.penduduk.count({ where }),
    ]);

    // Get statistics untuk ditampilkan
    const stats = await prisma.penduduk.groupBy({
      by: ['agama'],
      _count: { agama: true },
    });

    const agamaStats = stats.reduce((acc, item) => {
      acc[item.agama] = item._count.agama;
      return acc;
    }, {});

    // Get total gender counts from DB (not page-only)
    const genderStats = await prisma.penduduk.groupBy({ by: ['jenisKelamin'], where: { deletedAt: null }, _count: true });
    const totalLaki = genderStats.find(g => g.jenisKelamin === 'LAKI_LAKI')?._count || 0;
    const totalPerempuan = genderStats.find(g => g.jenisKelamin === 'PEREMPUAN')?._count || 0;

    // Get unique values untuk filter (cached)
    let agamaList, pekerjaanList, statusPerkawinanList;
    const cachedFilters = filterCache.get('penduduk_filters');
    if (cachedFilters) {
      agamaList = cachedFilters.agamaList;
      pekerjaanList = cachedFilters.pekerjaanList;
      statusPerkawinanList = cachedFilters.statusPerkawinanList;
    } else {
      [agamaList, pekerjaanList, statusPerkawinanList] = await Promise.all([
        prisma.penduduk.groupBy({ by: ['agama'], where: { deletedAt: null } }),
        prisma.penduduk.groupBy({ by: ['pekerjaan'], where: { deletedAt: null } }),
        prisma.penduduk.groupBy({ by: ['statusPerkawinan'], where: { deletedAt: null } }),
      ]);
      agamaList = agamaList.map(a => a.agama);
      pekerjaanList = pekerjaanList.map(p => p.pekerjaan);
      statusPerkawinanList = statusPerkawinanList.map(s => s.statusPerkawinan);
      filterCache.set('penduduk_filters', { agamaList, pekerjaanList, statusPerkawinanList });
    }

    const totalPages = Math.ceil(total / limit);

    res.render('penduduk', {
      title: 'Data Penduduk Desa - DataDesaKu',
      user: req.user || null,
      penduduk,
      search: search || '',
      filters: {
        agama: agama || 'all',
        jenisKelamin: jenisKelamin || 'all',
        pekerjaan: pekerjaan || 'all',
        statusPerkawinan: statusPerkawinan || 'all',
        sort: sort || '',
        umurMin: umurMin || '',
        umurMax: umurMax || '',
      },
      agamaList,
      pekerjaanList,
      statusPerkawinanList,
      agamaStats,
      totalLaki,
      totalPerempuan,
      currentPage: parseInt(page),
      totalPages,
      total,
      messages: req.flash(),
    });
  } catch (error) {
    console.error('Error fetching public penduduk data:', error);
    res.render('penduduk', {
      title: 'Data Penduduk Desa - DataDesaKu',
      user: req.user || null,
      penduduk: [],
      search: '',
      filters: { agama: 'all', jenisKelamin: 'all', pekerjaan: 'all', statusPerkawinan: 'all', sort: '', umurMin: '', umurMax: '' },
      agamaList: [],
      pekerjaanList: [],
      statusPerkawinanList: [],
      agamaStats: {},
      totalLaki: 0,
      totalPerempuan: 0,
      currentPage: 1,
      totalPages: 1,
      total: 0,
      messages: [{ error: ['Terjadi kesalahan saat memuat data'] }],
    });
  }
});

// 404 Handler
app.use((req, res, next) => {
  if (req.accepts('json') && !req.accepts('html')) {
    return res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan', code: 'NOT_FOUND' });
  }
  res.status(404).render('error/404', { title: '404 - Halaman Tidak Ditemukan' });
});

// Centralized Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

// Share session & passport with Socket.IO for admin room auth
io.engine.use(sessionMiddleware);
io.engine.use(passport.initialize());
io.engine.use(passport.session());

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`[WebSocket] Client connected: ${socket.id}`);
  const isAdmin = socket.request.user && socket.request.user.role === 'ADMIN';

  // Join admin rooms (authenticated admins only)
  socket.on('join-admin-scan', () => {
    if (!isAdmin) return;
    socket.join('admin-scan');
    console.log(`[WebSocket] Admin ${socket.id} joined admin-scan room`);
  });

  socket.on('join-admin-kartu', () => {
    if (!isAdmin) return;
    socket.join('admin-kartu');
    console.log(`[WebSocket] Admin ${socket.id} joined admin-kartu room`);
  });

  socket.on('join-admin-dashboard', () => {
    if (!isAdmin) return;
    socket.join('admin-dashboard');
    console.log(`[WebSocket] Admin ${socket.id} joined admin-dashboard room`);
  });

  socket.on('disconnect', () => {
    console.log(`[WebSocket] Client disconnected: ${socket.id}`);
  });
});

const { closeRedis } = require('./middleware/redisRateLimiter');

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  console.log(`\n[🛑] Received ${signal}. Shutting down gracefully...`);
  try {
    await prisma.$disconnect();
    console.log('[✓] Prisma disconnected');
    await closeRedis();
    server.close(() => {
      console.log('[✓] HTTP server closed');
      process.exit(0);
    });
    io.close(() => {
      console.log('[✓] Socket.IO server closed');
    });
  } catch (err) {
    console.error('[✗] Error during shutdown:', err);
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

server.listen(PORT, () => {
  console.log(`[🚀] DataDesaKu listening at http://localhost:${PORT}`);
  console.log(`[📱] Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('[🔌] WebSocket server ready');
});
