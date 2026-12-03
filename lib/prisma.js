const { PrismaClient } = require('@prisma/client');

// Singleton PrismaClient - satu instance untuk seluruh aplikasi
// Mencegah exhausted connection pool akibat multiple instance

let prisma;

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient();
} else {
  // Dalam development, gunakan global variable agar tidak buat instance baru saat hot-reload
  if (!global._prisma) {
    global._prisma = new PrismaClient({
      log: ['warn', 'error'],
    });
  }
  prisma = global._prisma;
}

module.exports = prisma;
