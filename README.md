# 📱 DataDesaKu - Sistem Pendataan Desa Digital

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node.js](https://img.shields.io/badge/node.js-v18%2B-brightgreen)

DataDesaKu adalah aplikasi web modern untuk pendataan dan manajemen data penduduk desa secara digital. Dengan antarmuka yang intuitif dan fitur-fitur lengkap, aplikasi ini membantu desa dalam mengelola data penduduk dengan lebih efisien.

## ✨ Fitur Utama

- **🔐 Sistem Autentikasi** - Login/Register dengan enkripsi password bcryptjs
- **👥 Manajemen Data Penduduk** - CRUD data penduduk dengan validasi lengkap
- **📝 Sistem Pengajuan** - Pengajuan data penduduk yang dapat disetujui/ditolak
- **🏠 Informasi Desa** - Kelola informasi umum desa
- **💳 Kartu Identitas Digital** - Generate kartu identitas desa dengan NFC/RFID
- **📊 Dashboard Admin** - Dashboard administratif dengan statistik real-time
- **🔄 Real-time Updates** - WebSocket integration dengan Socket.IO
- **📱 Responsive Design** - Mobile-friendly dengan Tailwind CSS
- **🔒 Rate Limiting** - Proteksi API dari abuse
- **⚡ Modern UI** - Desain modern dengan color scheme sky blue

## 🛠️ Tech Stack

### Backend

- **Express 5.1** - Web framework Node.js
- **Prisma ORM** - Database abstraction layer
- **MySQL** - Database relasional
- **Passport.js** - Authentication middleware
- **Socket.IO** - Real-time communication

### Frontend

- **EJS** - Server-side templating
- **Tailwind CSS 4** - Utility-first CSS framework
- **Font Awesome** - Icon library
- **Responsive Grid** - Mobile-first layout

### Utilities

- **bcryptjs** - Password hashing
- **dotenv** - Environment variables
- **Morgan** - HTTP request logger
- **Multer** - File upload handling
- **express-session** - Session management
- **connect-flash** - Flash messages
- **node-cache** - In-memory caching

## 📋 Prerequisites

- Node.js v18+
- MySQL 8.0+
- npm atau yarn

## 🚀 Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/fauzaro01/DataDesaKu.git
cd DataDesaKu
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment Variables

Buat file `.env` di root directory:

```env
# Database
DATABASE_URL="mysql://user:password@localhost:3306/datadesaku"

# Session
SESSION_SECRET="your-secret-key-change-this"

# Environment
NODE_ENV="development"
PORT=3000

# API Keys (jika diperlukan)
API_KEY="your-api-key"
```

### 4. Setup Database

```bash
# Generate Prisma client
npm run db:generate

# Jalankan migrations
npm run db:migrate

# Seed database dengan data dummy (opsional)
npm run db:seed
```

### 5. Build Tailwind CSS

```bash
npm run tailwind
```

Atau untuk production:

```bash
npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify
```

### 6. Jalankan Aplikasi

**Development (dengan hot-reload):**

```bash
npm run dev
```

**Production:**

```bash
npm start
```

Aplikasi akan berjalan di `http://localhost:3000`

## 📁 Struktur Project

```
DataDesaKu/
├── arduino/                          # Arduino sketch untuk scanner RFID
│   └── sketch_scanner_datadesaku/
├── config/
│   └── passport.js                  # Konfigurasi Passport authentication
├── lib/
│   ├── activityLog.js              # Logger aktivitas
│   └── prisma.js                   # Prisma client singleton
├── middleware/
│   ├── apiKeyAuth.js               # API key authentication
│   └── rateLimiter.js              # Rate limiting middleware
├── prisma/
│   ├── schema.prisma               # Prisma data model
│   ├── seed.js                     # Database seeding
│   └── migrations/                 # Database migrations
├── route/
│   ├── admin.js                    # Admin routes
│   ├── api.js                      # API routes
│   ├── auth.js                     # Authentication routes
│   ├── infoDesa.js                 # Desa info routes
│   ├── penduduk.js                 # Resident data routes
│   └── pengajuan.js                # Application routes
├── views/
│   ├── index.ejs                   # Home page
│   ├── penduduk.ejs                # Resident list page
│   ├── profile.ejs                 # User profile
│   ├── admin/                      # Admin templates
│   │   ├── info-desa.ejs
│   │   ├── pengajuan.ejs
│   │   ├── scan.ejs
│   │   ├── kartu/                  # Card/ID templates
│   │   └── penduduk/               # Resident management
│   ├── auth/                       # Auth templates
│   │   ├── login.ejs
│   │   └── register.ejs
│   ├── dashboard/                  # Dashboard templates
│   ├── error/                      # Error pages
│   └── pengajuan/                  # Application templates
├── public/
│   ├── input.css                   # Tailwind source CSS
│   ├── tailwind.css                # Compiled Tailwind CSS
│   └── img/                        # Images & favicon
├── index.js                        # Entry point aplikasi
├── package.json                    # Dependencies
└── .env                           # Environment variables (git ignored)
```

## 📚 Database Schema

### Users

- **id** (Int, PK) - User ID
- **email** (String, Unique) - Email user
- **password** (String) - Hashed password
- **nama** (String) - Nama lengkap
- **role** (Enum: ADMIN, USER) - Peran user
- **isActive** (Boolean) - Status aktif
- **lastLogin** (DateTime) - Terakhir login

### Penduduk (Residents)

- **id** (Int, PK)
- **nik** (String, Unique) - Nomor Induk Kependudukan
- **nama** (String)
- **alamat** (Text)
- **agama** (Enum)
- **tanggalLahir** (DateTime)
- **jenisKelamin** (Enum: LAKI_LAKI, PEREMPUAN)
- **pekerjaan** (String)
- **statusPerkawinan** (Enum)
- **tempatLahir** (String)
- **noTelepon** (String)
- **foto** (String) - Path ke file foto
- **uidKartu** (String, Unique) - UID untuk RFID card
- **userId** (Int, FK) - Referensi ke Users

### PengajuanPenduduk (Resident Applications)

- **id** (Int, PK)
- **userId** (Int, FK) - User yang mengajukan
- **adminId** (Int, FK) - Admin yang menyetujui
- **status** (Enum: PENDING, DISETUJUI, DITOLAK)
- **catatan** (Text) - Catatan admin
- **createdAt** (DateTime)
- **updatedAt** (DateTime)

## 🔑 Routes & Endpoints

### Public Routes

- `GET /` - Halaman beranda
- `GET /penduduk` - Daftar penduduk publik
- `GET /auth/login` - Login page
- `GET /auth/register` - Register page

### Authentication Routes

- `POST /auth/login` - Login
- `POST /auth/register` - Register
- `GET /auth/logout` - Logout

### Admin Routes

- `GET /admin` - Dashboard admin
- `GET /admin/penduduk` - Manajemen penduduk
- `POST /admin/penduduk/tambah` - Tambah penduduk
- `GET /admin/penduduk/:id/edit` - Edit penduduk
- `POST /admin/penduduk/:id/update` - Update penduduk
- `DELETE /admin/penduduk/:id` - Hapus penduduk
- `GET /admin/pengajuan` - Manajemen pengajuan
- `POST /admin/pengajuan/:id/approve` - Setujui pengajuan
- `POST /admin/pengajuan/:id/reject` - Tolak pengajuan
- `GET /admin/kartu` - Generate/kelola kartu identitas
- `GET /admin/info-desa` - Informasi desa

### User Routes

- `GET /penduduk/:id` - Detail penduduk
- `GET /profile` - Profil user
- `POST /profile/update` - Update profil

### Pengajuan Routes

- `GET /pengajuan/form` - Form pengajuan
- `POST /pengajuan/submit` - Submit pengajuan
- `GET /pengajuan/status` - Status pengajuan

### API Routes

- `GET /api/penduduk` - Get all residents (JSON)
- `GET /api/penduduk/:id` - Get resident detail
- `GET /api/user/profile` - Get current user profile

## 🔐 Keamanan

- ✅ Password hashing dengan bcryptjs
- ✅ Session-based authentication
- ✅ CSRF protection via Express
- ✅ Rate limiting pada API routes
- ✅ HTTP-only cookies
- ✅ Input validation & sanitization
- ✅ Role-based access control (RBAC)
- ✅ Secure headers

## 📝 Available Scripts

```bash
# Development dengan auto-reload
npm run dev

# Jalankan aplikasi production
npm start

# Watch Tailwind CSS changes
npm run tailwind

# Database commands
npm run db:migrate      # Jalankan migration
npm run db:generate     # Generate Prisma client
npm run db:push         # Push schema ke database
npm run db:seed         # Seed database
npm run db:reset        # Reset database & seed

# Postinstall (auto-run)
npm run postinstall     # Generate + Push schema
```

## 🎨 Customization

### Color Scheme

Aplikasi menggunakan Tailwind CSS dengan skema warna **Sky Blue** (biru muda). Untuk mengubah warna:

1. Edit `public/input.css` - Ubah color palette di `@layer components`
2. Rebuild CSS:

```bash
npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify
```

### Logo & Branding

- Logo/favicon terletak di `public/img/favicon.ico`
- Update nama brand di templates EJS
- Sesuaikan warna gradient di navbar/footer

## 🚨 Troubleshooting

### Error: `DATABASE_URL` tidak terdefinisi

**Solusi:** Pastikan file `.env` sudah dibuat dan `DATABASE_URL` sudah diset dengan benar.

### Error: `prisma:generate` gagal

**Solusi:**

```bash
npm run db:generate
npx prisma db push
```

### Error: Port 3000 sudah digunakan

**Solusi:** Ubah PORT di `.env` atau stop proses yang menggunakan port 3000:

```bash
# Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force
```

### Tailwind CSS tidak ter-compile

**Solusi:**

```bash
npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify
```

## 📱 Arduino Integration

Project ini dilengkapi dengan Arduino sketch untuk RFID scanner:

- **File:** `arduino/sketch_scanner_datadesaku/sketch_scanner_datadesaku.ino`
- **Fungsi:** Scan UID kartu identitas desa
- **Komunikasi:** Serial/HTTP ke aplikasi web

## 🤝 Contributing

Kontribusi sangat diterima! Silakan:

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buka Pull Request

## 📄 License

Project ini dilisensikan di bawah MIT License - lihat file [LICENSE](LICENSE) untuk detail.

## 👤 Author

**Muhamad Fauzaan** - [fauzaro01](https://github.com/fauzaro01)

## 📧 Support

Untuk pertanyaan atau issues, silakan buat issue di [GitHub Issues](https://github.com/fauzaro01/DataDesaKu/issues)

## 🔔 Changelog

### v1.0.0

- ✅ Initial release
- ✅ Sistem autentikasi lengkap
- ✅ CRUD penduduk
- ✅ Sistem pengajuan
- ✅ Dashboard admin
- ✅ Kartu identitas digital
- ✅ Real-time updates dengan WebSocket
- ✅ Responsive design dengan Tailwind CSS

---

**Dibuat dengan ❤️ untuk desa-desa di Indonesia**
