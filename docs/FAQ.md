# Frequently Asked Questions (FAQ)

## 📋 General

### Apa itu DataDesaKu?

DataDesaKu adalah aplikasi web open-source untuk pendataan dan manajemen data penduduk desa secara digital. Aplikasi ini dirancang untuk membantu pemerintah desa mengelola data warganya dengan lebih efisien.

### Apakah DataDesaKu gratis?

Ya, DataDesaKu sepenuhnya gratis dan open-source di bawah lisensi MIT. Anda bebas menggunakan, memodifikasi, dan mendistribusikan aplikasi ini.

### Apakah bisa digunakan untuk kelurahan atau RW/RT?

Tentu! Meskipun dirancang untuk desa, DataDesaKu dapat disesuaikan untuk kelurahan, RW, RT, atau organisasi lain yang membutuhkan sistem pendataan.

---

## 🛠️ Installation & Setup

### System requirements apa saja yang dibutuhkan?

- Node.js v18 atau lebih baru
- MySQL 8.0 atau lebih baru
- RAM minimal 1GB (2GB recommended)
- Storage minimal 500MB untuk aplikasi + database

### Apakah bisa dijalankan di shared hosting?

Tidak recommended. DataDesaKu membutuhkan Node.js runtime dan MySQL. Gunakan VPS, cloud hosting (Railway, Render), atau dedicated server.

### Bagaimana cara install di Windows?

1. Install Node.js dari https://nodejs.org
2. Install MySQL dari https://dev.mysql.com/downloads/mysql/
3. Clone repository dan ikuti langkah instalasi di README.md

### Error: `prisma:generate` gagal

**Solusi:**
```bash
npm run db:generate
npx prisma db push
```

Jika masih error, hapus folder `node_modules` dan `package-lock.json`, lalu `npm install` lagi.

---

## 🔐 Authentication & Security

### Bagaimana cara membuat user admin pertama kali?

Setelah `npm run db:seed`, gunakan credentials default:
- **Email:** `admin@datadesaku.com`
- **Password:** `admin123`

**PENTING:** Ganti password setelah login pertama!

### Lupa password admin, bagaimana?

**Option 1: Via Database**
```sql
-- Generate hash untuk password "newpassword123"
-- Gunakan: https://bcrypt-generator.com/ (rounds: 12)

UPDATE Users SET password = '$2a$12$hashed_password_here' WHERE email = 'admin@datadesaku.com';
```

**Option 2: Reset via seed**
```bash
npm run db:reset  # WARNING: This deletes all data!
```

### Apakah data aman?

DataDesaKu menggunakan:
- bcryptjs untuk hash password (12 rounds)
- Session-based authentication
- HTTP-only cookies
- Rate limiting
- SQL injection prevention via Prisma ORM

Untuk production, **WAJIB** gunakan HTTPS/SSL.

---

## 💾 Database

### Apakah bisa pakai PostgreSQL atau MongoDB?

Saat ini hanya support MySQL. Untuk migrasi ke PostgreSQL/MongoDB, edit `prisma/schema.prisma` dan ganti provider.

### Bagaimana cara backup database?

**Manual Backup:**
```bash
mysqldump -u username -p database_name > backup.sql
```

**Restore:**
```bash
mysql -u username -p database_name < backup.sql
```

Untuk auto-backup, lihat [DEPLOYMENT.md](DEPLOYMENT.md#3-setup-backups).

### Database terlalu besar, bagaimana optimize?

```sql
-- Analyze tables
ANALYZE TABLE Penduduk, Users, Pengajuan;

-- Optimize tables
OPTIMIZE TABLE Penduduk, Users, Pengajuan;

-- Check indexes
SHOW INDEX FROM Penduduk;
```

---

## 💳 Arduino & IoT

### Hardware apa yang dibutuhkan untuk RFID scanner?

- ESP8266 (NodeMCU atau Wemos D1 Mini)
- MFRC522 RFID Reader Module
- RFID Cards (Mifare Classic 1K recommended)
- Jumper wires
- Power supply (USB atau 5V adapter)

### Apakah bisa pakai ESP32 atau Arduino Uno?

Ya! Edit `arduino/sketch_scanner_datadesaku/sketch_scanner_datadesaku.ino` untuk pin mapping ESP32/Uno.

### RFID scanner tidak bisa connect ke server

**Checklist:**
1. Pastikan ESP terhubung ke WiFi yang sama dengan server
2. Cek IP address server: `ipconfig` (Windows) atau `ifconfig` (Linux/Mac)
3. Verifikasi `IOT_API_KEY` di `.env` dan sketch Arduino sama
4. Test endpoint: `curl -X POST http://SERVER_IP:3000/api/scan-kartu -H "X-API-Key: your-key"`

### Kartu tidak terbaca

**Troubleshooting:**
1. Cek wiring MFRC522 (especially SDA & RST pins)
2. Test dengan contoh sketch MFRC522 library (DumpInfo)
3. Pastikan kartu adalah Mifare Classic 1K
4. Jarak kartu < 3cm dari reader

---

## 🎨 Customization

### Bagaimana cara ganti warna theme?

Edit `public/input.css` dan rebuild:

```bash
npx tailwindcss -i ./public/input.css -o ./public/tailwind.css --minify
```

Atau gunakan Tailwind config untuk custom colors.

### Bisa tambah field custom (misal: golongan darah)?

Ya! Edit:
1. `prisma/schema.prisma` - tambah field di model `Penduduk`
2. Run: `npx prisma migrate dev --name add_golongan_darah`
3. Update views (`views/admin/penduduk/tambah.ejs`, `edit.ejs`)
4. Update routes (`route/penduduk.js`)

### Bagaimana cara ganti logo?

Replace file `public/img/favicon.ico` dengan logo Anda, lalu edit:
- `views/index.ejs` (navbar brand)
- Footer di semua EJS files

---

## 🚀 Deployment & Production

### Apakah bisa deploy gratis?

Ya! Platform dengan free tier:
- **Railway** (recommended) - 500 hours/month gratis
- **Render** - 750 hours/month gratis
- **Fly.io** - 3 small apps gratis

### Aplikasi lambat setelah deploy

**Performance Tips:**
1. Enable MySQL query caching
2. Gunakan Redis untuk session store (default: memory)
3. Setup CDN untuk static assets
4. Enable gzip compression di Nginx
5. Optimize images (compress, WebP format)
6. Add database indexes

### Error 502 Bad Gateway di production

**Troubleshooting:**
```bash
# Check if app is running
pm2 status

# Check logs
pm2 logs datadesaku
tail -f /var/log/nginx/error.log

# Restart app
pm2 restart datadesaku

# Check port
sudo netstat -tulpn | grep 3000
```

---

## 👥 Usage & Features

### Berapa maksimal data penduduk yang bisa disimpan?

Tidak ada limit dari aplikasi. Tergantung resource server Anda. Tested dengan 10,000+ data tanpa masalah.

### Apakah ada fitur export Excel?

Belum ada di v1.0.0. Planned untuk v1.1.0. Saat ini bisa export manual via:
```sql
SELECT * FROM Penduduk INTO OUTFILE '/tmp/penduduk.csv'
FIELDS TERMINATED BY ','
ENCLOSED BY '"'
LINES TERMINATED BY '\n';
```

### Apakah ada mobile app?

Belum. Saat ini responsive web only. Mobile app (React Native/Flutter) ada di roadmap.

### Bagaimana cara import data existing dari Excel?

**Manual method:**
1. Convert Excel to CSV
2. Import via MySQL:
   ```sql
   LOAD DATA INFILE '/path/to/penduduk.csv'
   INTO TABLE Penduduk
   FIELDS TERMINATED BY ','
   ENCLOSED BY '"'
   LINES TERMINATED BY '\n'
   IGNORE 1 ROWS;
   ```

Atau buat custom import script dengan library seperti `xlsx` atau `csv-parser`.

---

## 🐛 Troubleshooting

### Port 3000 sudah digunakan

**Windows:**
```powershell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process
```

**Linux/Mac:**
```bash
lsof -ti:3000 | xargs kill -9
```

Atau ganti PORT di `.env`.

### Session logout otomatis terus

Cek:
1. `SESSION_SECRET` di `.env` tidak boleh kosong
2. Cookie settings di `index.js` (set `secure: false` untuk development tanpa HTTPS)
3. Browser allows cookies

### Upload foto gagal

**Checklist:**
1. Folder `public/img/upload/` exists dan writable
2. File size < 5MB
3. Format: JPG, JPEG, PNG only
4. Check Multer configuration di routes

---

## 🤝 Contributing

### Bagaimana cara contribute?

Baca [CONTRIBUTING.md](../CONTRIBUTING.md) untuk detail lengkap. Singkatnya:
1. Fork repository
2. Create feature branch
3. Make changes
4. Submit Pull Request

### Menemukan bug, bagaimana report?

1. Cek apakah sudah ada [issue](https://github.com/fauzaro01/DataDesaKu/issues) serupa
2. Jika belum, create new issue dengan template Bug Report
3. Sertakan: steps to reproduce, expected vs actual behavior, environment info

### Punya ide fitur baru?

Create [Feature Request issue](https://github.com/fauzaro01/DataDesaKu/issues/new?template=feature_request.md) dengan detail use case dan mockup (jika ada).

---

## 📞 Support

### Masih punya pertanyaan?

- **GitHub Issues:** [Create new issue](https://github.com/fauzaro01/DataDesaKu/issues/new)
- **GitHub Discussions:** [Ask community](https://github.com/fauzaro01/DataDesaKu/discussions)
- **Email:** fauzaro01@gmail.com

---

**Last Updated:** August 14, 2026
