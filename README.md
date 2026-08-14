# 📱 DataDesaKu - Sistem Pendataan Desa Digital

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node.js](https://img.shields.io/badge/node.js-v18%2B-brightgreen)
![Build Status](https://img.shields.io/github/actions/workflow/status/fauzaro01/DataDesaKu/ci.yml?branch=main)
![Dependencies](https://img.shields.io/badge/dependencies-up%20to%20date-brightgreen)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)
![Maintenance](https://img.shields.io/badge/Maintained%3F-yes-green.svg)

DataDesaKu adalah aplikasi web modern untuk pendataan dan manajemen data penduduk desa secara digital. Dengan antarmuka yang intuitif dan fitur-fitur lengkap, aplikasi ini membantu desa dalam mengelola data penduduk dengan lebih efisien.

## 📸 Screenshots

<div align="center">

### Dashboard Admin
![Dashboard Admin](docs/screenshots/dashboard-admin.png)

### Data Penduduk
![Data Penduduk](docs/screenshots/data-penduduk.png)

### Kartu Identitas Digital
![Kartu Identitas](docs/screenshots/kartu-identitas.png)

### Mobile View
<img src="docs/screenshots/mobile-view.png" alt="Mobile View" width="300">

</div>

> **Note:** Tambahkan screenshots aplikasi Anda ke folder `docs/screenshots/`

## 🎥 Demo Video

[![Demo Video](https://img.youtube.com/vi/YOUR_VIDEO_ID/0.jpg)](https://www.youtube.com/watch?v=YOUR_VIDEO_ID)

> **Note:** Upload demo video ke YouTube dan ganti `YOUR_VIDEO_ID` dengan ID video Anda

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

### Setup Arduino RFID Scanner

1. **Hardware Requirements:**
   - ESP8266 (NodeMCU/Wemos D1 Mini)
   - MFRC522 RFID Reader Module
   - RFID Cards/Tags (Mifare Classic 1K)
   - Jumper wires

2. **Wiring Diagram:**
   ```
   MFRC522 → ESP8266
   SDA     → D2 (GPIO4)
   SCK     → D5 (GPIO14)
   MOSI    → D7 (GPIO13)
   MISO    → D6 (GPIO12)
   RST     → D3 (GPIO0)
   3.3V    → 3.3V
   GND     → GND
   ```

3. **Upload Firmware:**
   ```bash
   # Buka Arduino IDE
   # Install libraries: MFRC522, ESP8266WiFi, ESP8266HTTPClient
   # Buka file: arduino/sketch_scanner_datadesaku/sketch_scanner_datadesaku.ino
   # Edit WiFi credentials & API endpoint
   # Upload ke board ESP8266
   ```

4. **Konfigurasi API:**
   - Update `IOT_API_KEY` di `.env`
   - Endpoint: `POST /api/scan-kartu`
   - Scanner akan kirim UID kartu ke server otomatis

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Arduino RFID Scanner                      │
│                  (ESP8266 + MFRC522)                         │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP POST /api/scan-kartu
                         │ (IOT_API_KEY auth)
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                     Express Server                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Middleware  │  │    Routes    │  │  Controllers │      │
│  │ - Auth       │→ │ - /auth      │→ │ - Login      │      │
│  │ - RateLimit  │  │ - /admin     │  │ - CRUD       │      │
│  │ - APIKey     │  │ - /api       │  │ - Pengajuan  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                  │              │
│         └──────────────────┼──────────────────┘              │
│                            ▼                                 │
│                   ┌──────────────┐                           │
│                   │ Prisma ORM   │                           │
│                   └───────┬──────┘                           │
└───────────────────────────┼──────────────────────────────────┘
                            ▼
                   ┌──────────────┐
                   │ MySQL Server │
                   │ - Users      │
                   │ - Penduduk   │
                   │ - Kartu      │
                   │ - Pengajuan  │
                   │ - InfoDesa   │
                   │ - LogAktivitas│
                   └──────────────┘
                            │
                            ▼
        ┌──────────────────────────────────┐
        │     WebSocket (Socket.IO)        │
        │  Real-time notifications         │
        └──────────────────────────────────┘
                            │
                            ▼
                   ┌──────────────┐
                   │  EJS Views   │
                   │  + Tailwind  │
                   │    Browser   │
                   └──────────────┘
```

### Data Flow:
1. **Authentication:** User login → Passport.js → Session
2. **CRUD Operations:** Browser → Express Routes → Prisma → MySQL
3. **IoT Scan:** Arduino → API endpoint → Validate UID → Update DB → Socket emit
4. **Real-time Updates:** DB change → Socket.IO → Client notification

## 🐳 Docker Deployment

### Quick Start dengan Docker Compose:

```bash
# Clone & masuk ke directory
git clone https://github.com/fauzaro01/DataDesaKu.git
cd DataDesaKu

# Copy .env
cp .env.example .env
# Edit .env sesuai kebutuhan

# Build & run
docker-compose up -d

# Akses aplikasi
# http://localhost:3000
```

### Manual Docker Build:

```bash
# Build image
docker build -t datadesaku:latest .

# Run container
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL="mysql://root:password@mysql:3306/datadesaku" \
  -e SESSION_SECRET="your-secret" \
  -e IOT_API_KEY="your-api-key" \
  --name datadesaku-app \
  datadesaku:latest
```

### Docker Compose Services:
- **app**: Node.js application (port 3000)
- **mysql**: MySQL 8.0 database (port 3306)
- **adminer**: Database web UI (port 8080)

## 🌐 Demo & Deployment

Live demo tersedia di: **[Coming Soon]**

### Deploy ke Railway:

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template)

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Deploy
railway up
```

### Deploy ke Vercel (Backend only):

**Note:** Vercel lebih cocok untuk serverless. Untuk full-stack, gunakan Railway/Render.

## 📚 API Documentation

API documentation tersedia dalam format OpenAPI 3.0. Setelah aplikasi berjalan, akses:

**Swagger UI:** `http://localhost:3000/api-docs`

### Core Endpoints:

#### Authentication
```http
POST /auth/register
Content-Type: application/json

{
  "username": "string",
  "email": "string",
  "password": "string",
  "role": "WARGA|OPERATOR|ADMIN"
}
```

#### IoT API (Requires API Key)
```http
POST /api/scan-kartu
X-API-Key: your-iot-api-key
Content-Type: application/json

{
  "uid": "A1:B2:C3:D4"
}
```

#### Public API
```http
GET /api/penduduk?page=1&limit=10
GET /api/penduduk/:id
```

Untuk dokumentasi lengkap, lihat file `docs/api-spec.yaml` atau akses `/api-docs`.

## 🤝 Contributing

Kontribusi sangat diterima! Silakan baca [CONTRIBUTING.md](CONTRIBUTING.md) untuk detail proses development dan pull request.

**Quick Guide:**

1. Fork repository
2. Buat branch fitur (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push ke branch (`git push origin feature/AmazingFeature`)
5. Buka Pull Request

### Development Guidelines:
- Follow existing code style
- Write meaningful commit messages
- Update documentation untuk fitur baru
- Add tests untuk bug fixes/features
- Ensure all tests pass before PR

## 📚 Documentation

- 📖 [API Documentation](docs/api/API.md)
- 🚀 [Deployment Guide](docs/DEPLOYMENT.md)
- ❓ [FAQ - Frequently Asked Questions](docs/FAQ.md)
- 🤝 [Contributing Guide](CONTRIBUTING.md)
- 🔒 [Security Policy](SECURITY.md)
- 📝 [Changelog](CHANGELOG.md)

## 🔒 Security

Untuk melaporkan vulnerability, lihat [SECURITY.md](SECURITY.md). **Jangan buat public issue untuk security bugs.**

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
