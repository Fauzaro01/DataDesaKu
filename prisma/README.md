# Schema Database DataDesaKu

## 📋 Deskripsi
Schema Prisma untuk aplikasi pengelola data penduduk desa yang mendukung sistem role-based dengan admin dan user, pengajuan kependudukan, dan penerbitan kartu identitas desa.

## 🗂️ Struktur Database

### 1. **Model User**
Model utama untuk autentikasi dan otorisasi pengguna.

**Fields:**
- `id` (Int, Primary Key): ID unik pengguna
- `email` (String, Unique): Email untuk login
- `password` (String): Password terenkripsi
- `nama` (String): Nama lengkap pengguna
- `role` (UserRole): ADMIN atau USER
- `createdAt/updatedAt` (DateTime): Timestamp

**Relasi:**
- One-to-Many dengan `PengajuanPenduduk` (sebagai pengaju)
- One-to-Many dengan `PengajuanPenduduk` (sebagai admin approver)
- One-to-Many dengan `KartuIdentitas` (sebagai admin penerbit)
- One-to-One dengan `Penduduk`
- One-to-Many dengan `ActivityLog`

### 2. **Model Penduduk**
Model untuk menyimpan data lengkap penduduk desa.

**Fields Utama:**
- `id` (Int, Primary Key): ID unik penduduk
- `nik` (String, Unique): Nomor Induk Kependudukan
- `nama` (String): Nama lengkap
- `alamat` (Text): Alamat lengkap
- `umur` (Int): Umur
- `agama` (Enum): Agama (Islam, Kristen, dll)
- `tanggalLahir` (DateTime): Tanggal lahir
- `jenisKelamin` (Enum): Laki-laki atau Perempuan
- `pekerjaan` (String): Pekerjaan
- `statusPerkawinan` (Enum): Status perkawinan
- `tempatLahir` (String): Tempat lahir
- `noTelepon` (String, Optional): Nomor telepon
- `namaAyah/namaIbu` (String, Optional): Nama orang tua

**Relasi:**
- One-to-One dengan `User`
- One-to-Many dengan `KartuIdentitas`

### 3. **Model PengajuanPenduduk**
Model untuk user biasa mengajukan diri menjadi penduduk yang harus diapprove admin.

**Fields:**
- Semua field yang sama dengan `Penduduk`
- `status` (StatusPengajuan): PENDING, DISETUJUI, DITOLAK
- `catatanAdmin` (Text, Optional): Alasan jika ditolak
- `approvedAt` (DateTime, Optional): Waktu persetujuan

**Relasi:**
- Many-to-One dengan `User` (pengaju)
- Many-to-One dengan `User` (admin approver)

### 4. **Model KartuIdentitas**
Model untuk kartu pengenal khusus desa.

**Fields:**
- `id` (Int, Primary Key): ID unik kartu
- `nomorKartu` (String, Unique): Nomor unik kartu desa
- `tanggalTerbit` (DateTime): Tanggal penerbitan
- `tanggalKadaluarsa` (DateTime): Tanggal kadaluarsa
- `status` (StatusKartu): AKTIF, TIDAK_AKTIF, KADALUARSA
- `fotoPath` (String, Optional): Path file foto
- `tandaTanganPath` (String, Optional): Path file tanda tangan
- `keterangan` (Text, Optional): Catatan tambahan

**Relasi:**
- Many-to-One dengan `Penduduk`
- Many-to-One dengan `User` (admin penerbit)

### 5. **Model InfoDesa**
Model untuk menyimpan informasi umum desa.

**Fields:**
- Nama desa, kecamatan, kabupaten, provinsi
- Kode pos, kepala desa
- Alamat kantor, kontak

### 6. **Model ActivityLog**
Model untuk audit trail dan logging aktivitas sistem.

**Fields:**
- `action` (String): Jenis aktivitas (CREATE, UPDATE, DELETE, LOGIN, dll)
- `tableName` (String): Nama tabel yang dipengaruhi
- `oldValues/newValues` (Text): Data lama dan baru dalam format JSON
- `ipAddress/userAgent` (String): Info teknis

## 🔗 Relasi Antar Model

```
User (1) ←→ (0..1) Penduduk
User (1) ←→ (0..n) PengajuanPenduduk [sebagai pengaju]
User (1) ←→ (0..n) PengajuanPenduduk [sebagai approver]
User (1) ←→ (0..n) KartuIdentitas [sebagai penerbit]
User (1) ←→ (0..n) ActivityLog

Penduduk (1) ←→ (0..n) KartuIdentitas
```

## 📊 Enum Types

### UserRole
- `ADMIN`: Administrator sistem
- `USER`: Pengguna biasa

### JenisKelamin
- `LAKI_LAKI`
- `PEREMPUAN`

### Agama
- `ISLAM`, `KRISTEN`, `KATOLIK`, `HINDU`, `BUDDHA`, `KONGHUCU`, `LAINNYA`

### StatusPerkawinan
- `BELUM_MENIKAH`, `MENIKAH`, `CERAI_HIDUP`, `CERAI_MATI`

### StatusPengajuan
- `PENDING`: Menunggu review admin
- `DISETUJUI`: Diterima, user akan dibuat entry di tabel Penduduk
- `DITOLAK`: Ditolak dengan catatan admin

### StatusKartu
- `AKTIF`: Kartu masih berlaku
- `TIDAK_AKTIF`: Kartu dinonaktifkan
- `KADALUARSA`: Kartu sudah kadaluarsa

## 🔄 Flow Sistem

1. **Registrasi User**: User biasa mendaftar dengan role USER
2. **Pengajuan Penduduk**: User mengisi form pengajuan dengan data lengkap
3. **Review Admin**: Admin ADMIN mereview pengajuan (setujui/tolak)
4. **Pembuatan Penduduk**: Jika disetujui, data dipindah ke tabel Penduduk
5. **Penerbitan Kartu**: Admin dapat menerbitkan kartu identitas untuk penduduk
6. **Logging**: Semua aktivitas dicatat di ActivityLog

## 🛠️ Setup Database

```bash
# Generate Prisma Client
npx prisma generate

# Jalankan migrasi
npx prisma migrate dev --name init

# (Opsional) Seed database
npx prisma db seed
```

## 📝 Catatan Pengembangan

- Pastikan validasi data di level aplikasi (email format, NIK unique, dll)
- Implementasikan hashing password yang kuat
- Gunakan middleware untuk logging otomatis
- Pertimbangkan soft delete untuk data penting
- Backup rutin database