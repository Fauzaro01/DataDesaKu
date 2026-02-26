# Changelog

Semua perubahan penting pada project DataDesaKu akan didokumentasikan di file ini.

Format ini mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
dan project ini mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-26

### Added

- ✨ **Sistem Autentikasi Lengkap**
  - Login dan register dengan enkripsi password bcryptjs
  - Passport.js authentication strategy
  - Session management dengan express-session
  - Role-based access control (ADMIN/USER)
  - Flash messages untuk feedback user

- 👥 **Manajemen Data Penduduk**
  - CRUD operations untuk data penduduk
  - Validasi input data lengkap
  - Upload foto profil penduduk
  - Pencarian dan filter penduduk
  - Ekspor data penduduk

- 📝 **Sistem Pengajuan Penduduk**
  - Form pengajuan data penduduk
  - Workflow approve/reject untuk admin
  - Notifikasi status pengajuan
  - Tracking history pengajuan
  - Catatan admin pada setiap pengajuan

- 🏠 **Manajemen Informasi Desa**
  - Edit profile desa
  - Kelola data desa
  - Informasi publik desa

- 💳 **Kartu Identitas Digital**
  - Generate kartu identitas desa
  - Support RFID/NFC integration
  - Unique UID untuk setiap kartu
  - Scanner kartu dengan Arduino

- 📊 **Dashboard Admin**
  - Dashboard dengan statistik real-time
  - Grafik data penduduk
  - Widget summary
  - Monitor aktivitas sistem

- 🔄 **Real-time Updates**
  - WebSocket integration dengan Socket.IO
  - Live notifications
  - Real-time data synchronization
  - Activity logging

- 📱 **Responsive Design**
  - Mobile-first approach
  - Responsive grid layout
  - Touch-friendly interface
  - Optimized untuk semua screen size

- 🎨 **Modern UI/UX**
  - Tailwind CSS 4 utility-first framework
  - Sky blue color scheme (lembut & modern)
  - Font Awesome icons
  - EJS templating engine
  - Consistent design language

- 🔐 **Security Features**
  - Password hashing dengan bcryptjs
  - Rate limiting pada API routes
  - CSRF protection
  - HTTP-only cookies
  - Input validation & sanitization
  - SQL injection prevention dengan Prisma ORM
  - Secure session management

- 📦 **Database**
  - Prisma ORM untuk database abstraction
  - MySQL 8.0+ support
  - Database migrations
  - Database seeding
  - Schema versioning

- 📡 **API Endpoints**
  - RESTful API untuk data penduduk
  - JSON responses
  - API key authentication
  - CORS support

- 🔌 **Arduino Integration**
  - Sketch untuk RFID scanner
  - Serial communication
  - HTTP API untuk device communication

- 📝 **Logging & Monitoring**
  - Morgan HTTP request logging
  - Activity log system
  - Error tracking
  - Debug mode support

- ⚙️ **Developer Tools**
  - Nodemon untuk auto-reload development
  - Tailwind CSS watch mode
  - Prisma Studio untuk database management
  - Environment variable support

### Fixed

- N/A (Initial release)

### Changed

- N/A (Initial release)

### Removed

- N/A (Initial release)

### Security

- Implementasi bcryptjs untuk password hashing
- Session secret configuration
- Rate limiting middleware
- Input validation lengkap
- Secure cookie settings
- Role-based authorization

### Performance

- Database query optimization dengan Prisma
- In-memory caching dengan node-cache
- Minified CSS production build
- Efficient image handling
- Request/response compression support

## [Unreleased]

### Planned Features

- 📊 Advanced analytics & reporting
- 🔔 Email notification system
- 📱 Mobile app (React Native)
- 🌐 Multi-language support
- 🗺️ Map integration untuk lokasi penduduk
- 🔐 Two-factor authentication
- 📄 PDF export untuk laporan
- 🔗 Integration dengan sistem SIPIL nasional
- 📊 Dashboard user dengan self-service data update
- 🎯 Activity timeline
- 🔄 Batch import data Excel

---

## Format Changelog

### Untuk setiap versi, gunakan format:

```markdown
## [VERSION] - YYYY-MM-DD

### Added

- Deskripsi fitur baru

### Changed

- Deskripsi perubahan existing feature

### Deprecated

- Deskripsi feature yang akan dihapus

### Removed

- Deskripsi feature yang sudah dihapus

### Fixed

- Deskripsi bug fix

### Security

- Deskripsi security improvement
```

### Kategori:

- **Added** - Fitur baru
- **Changed** - Perubahan fitur existing
- **Deprecated** - Fitur yang akan dihapus di versi mendatang
- **Removed** - Fitur yang sudah dihapus
- **Fixed** - Bug fixes
- **Security** - Security improvements/fixes

---

## Cara Contribute ke Changelog

1. Ketika membuat PR, tambahkan entry ke section `[Unreleased]`
2. Gunakan kategori yang sesuai
3. Deskripsi harus jelas dan ringkas
4. Referensi issue number jika ada: `(fixes #123)`

Contoh:

```markdown
### Added

- Support untuk export PDF laporan penduduk (fixes #42)
```

---

**Last Updated:** 2026-02-26
