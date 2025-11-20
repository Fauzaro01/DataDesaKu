const express = require('express');
const NodeCache = require('node-cache');
const { PrismaClient } = require('@prisma/client');
const router = express.Router();
const cache = new NodeCache({ stdTTL: 300 });
const prisma = new PrismaClient();

// GET /api/kartu - Mendapatkan semua data kartu
router.get('/kartu', async (req, res) => {
    try {
        // Check cache first
        const cacheKey = 'all_kartu_data';
        const cachedData = cache.get(cacheKey);
        
        if (cachedData) {
            return res.json({
                success: true,
                data: cachedData,
                source: 'cache'
            });
        }

        const pendudukData = await prisma.penduduk.findMany({
            select: {
                id: true,
                nama: true,
                nik: true,
                uidKartu: true,
                foto: true,
                createdAt: true,
                updatedAt: true
            },
            orderBy: [
                { uidKartu: { sort: 'desc', nulls: 'last' } },
                { nama: 'asc' }
            ]
        });

        // Separate data into categories
        const withCard = pendudukData.filter(p => p.uidKartu);
        const withoutCard = pendudukData.filter(p => !p.uidKartu);

        const result = {
            summary: {
                total: pendudukData.length,
                withCard: withCard.length,
                withoutCard: withoutCard.length,
                percentage: pendudukData.length > 0 ? 
                    Math.round((withCard.length / pendudukData.length) * 100) : 0
            },
            withCard,
            withoutCard
        };

        // Cache the result
        cache.set(cacheKey, result);

        res.json({
            success: true,
            data: result,
            source: 'database'
        });

    } catch (error) {
        console.error('Error fetching kartu data:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal mengambil data kartu',
            error: error.message
        });
    }
});

// POST /api/kartu/scan - Endpoint untuk scan kartu dari IoT device
router.post('/kartu/scan', async (req, res) => {
    try {
        const { uid_kartu, device_id, timestamp } = req.body;

        // Validasi input
        if (!uid_kartu) {
            return res.status(400).json({
                success: false,
                message: 'UID kartu diperlukan',
                code: 'MISSING_UID'
            });
        }

        // Validasi format UID (contoh: harus 8-16 karakter alphanumeric)
        if (!/^[A-Fa-f0-9]{8,16}$/i.test(uid_kartu)) {
            return res.status(400).json({
                success: false,
                message: 'Format UID kartu tidak valid',
                code: 'INVALID_UID_FORMAT'
            });
        }

        // Check if UID already exists
        const existingCard = await prisma.penduduk.findFirst({
            where: { uidKartu: uid_kartu },
            select: {
                id: true,
                nama: true,
                nik: true,
                foto: true,
                tempatLahir: true,
                tanggalLahir: true,
                jenisKelamin: true,
                uidKartu: true
            }
        });

        // Get Socket.IO instance
        const io = req.app.get('io');

        if (existingCard) {
            // Log scan activity
            console.log(`[KARTU SCAN] UID ${uid_kartu} sudah terdaftar untuk ${existingCard.nama}`);
            
            // Emit WebSocket event untuk kartu terdaftar
            io.to('admin-scan').emit('card-scanned', {
                success: true,
                status: 'registered',
                uid_kartu,
                penduduk: existingCard,
                scanned_at: new Date().toISOString(),
                device_id: device_id || 'unknown'
            });

            io.to('admin-kartu').emit('card-registered-scan', {
                uid_kartu,
                penduduk: existingCard,
                scanned_at: new Date().toISOString()
            });
            
            return res.json({
                success: true,
                message: 'Kartu sudah terdaftar',
                data: {
                    uid_kartu,
                    status: 'registered',
                    penduduk: {
                        id: existingCard.id,
                        nama: existingCard.nama,
                        nik: existingCard.nik
                    }
                },
                code: 'ALREADY_REGISTERED'
            });
        }

        // Log new card scan
        console.log(`[KARTU SCAN] UID baru terdeteksi: ${uid_kartu} dari device: ${device_id || 'unknown'}`);

        // Store in temporary cache for admin to assign
        const tempData = {
            uid_kartu,
            device_id: device_id || null,
            timestamp: timestamp || new Date().toISOString(),
            scanned_at: new Date().toISOString()
        };

        // Cache with expiration (30 minutes)
        cache.set(`pending_card_${uid_kartu}`, tempData, 1800);

        // Emit WebSocket event untuk kartu belum terdaftar
        io.to('admin-scan').emit('card-scanned', {
            success: true,
            status: 'pending',
            uid_kartu,
            penduduk: null,
            scanned_at: new Date().toISOString(),
            device_id: device_id || 'unknown'
        });

        io.to('admin-kartu').emit('card-pending-scan', {
            uid_kartu,
            scanned_at: new Date().toISOString(),
            device_id: device_id || 'unknown'
        });

        res.json({
            success: true,
            message: 'Kartu baru terdeteksi, menunggu pendaftaran',
            data: {
                uid_kartu,
                status: 'pending',
                expires_at: new Date(Date.now() + 1800000).toISOString() // 30 minutes
            },
            code: 'PENDING_REGISTRATION'
        });

    } catch (error) {
        console.error('Error processing card scan:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal memproses scan kartu',
            error: error.message,
            code: 'SCAN_ERROR'
        });
    }
});

// GET /api/kartu/pending - Mendapatkan kartu yang belum didaftarkan
router.get('/kartu/pending', async (req, res) => {
    try {
        const cacheKeys = cache.keys();
        const pendingCards = [];

        for (const key of cacheKeys) {
            if (key.startsWith('pending_card_')) {
                const cardData = cache.get(key);
                if (cardData) {
                    pendingCards.push(cardData);
                }
            }
        }

        // Sort by scan time (newest first)
        pendingCards.sort((a, b) => new Date(b.scanned_at) - new Date(a.scanned_at));

        res.json({
            success: true,
            data: pendingCards,
            count: pendingCards.length
        });

    } catch (error) {
        console.error('Error fetching pending cards:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal mengambil data kartu pending',
            error: error.message
        });
    }
});

// POST /api/kartu/assign - Mendaftarkan UID kartu ke penduduk
router.post('/kartu/assign', async (req, res) => {
    try {
        const { uid_kartu, penduduk_id } = req.body;

        // Validasi input
        if (!uid_kartu || !penduduk_id) {
            return res.status(400).json({
                success: false,
                message: 'UID kartu dan ID penduduk diperlukan'
            });
        }

        // Check if UID already assigned
        const existingCard = await prisma.penduduk.findFirst({
            where: { uidKartu: uid_kartu }
        });

        if (existingCard) {
            return res.status(400).json({
                success: false,
                message: 'UID kartu sudah terdaftar',
                data: { assignedTo: existingCard.nama }
            });
        }

        // Check if penduduk exists and doesn't have card
        const penduduk = await prisma.penduduk.findUnique({
            where: { id: parseInt(penduduk_id) }
        });

        if (!penduduk) {
            return res.status(404).json({
                success: false,
                message: 'Penduduk tidak ditemukan'
            });
        }

        if (penduduk.uidKartu) {
            return res.status(400).json({
                success: false,
                message: 'Penduduk sudah memiliki kartu',
                data: { currentCard: penduduk.uidKartu }
            });
        }

        // Assign card to penduduk
        const updatedPenduduk = await prisma.penduduk.update({
            where: { id: parseInt(penduduk_id) },
            data: { uidKartu: uid_kartu }
        });

        // Remove from pending cache
        cache.del(`pending_card_${uid_kartu}`);
        
        // Clear kartu data cache to refresh
        cache.del('all_kartu_data');

        console.log(`[KARTU ASSIGN] UID ${uid_kartu} berhasil didaftarkan untuk ${updatedPenduduk.nama}`);

        // Emit WebSocket event untuk update real-time
        const io = req.app.get('io');
        io.to('admin-kartu').emit('card-assigned', {
            uid_kartu,
            penduduk: {
                id: updatedPenduduk.id,
                nama: updatedPenduduk.nama,
                nik: updatedPenduduk.nik
            }
        });

        res.json({
            success: true,
            message: 'Kartu berhasil didaftarkan',
            data: {
                uid_kartu,
                penduduk: {
                    id: updatedPenduduk.id,
                    nama: updatedPenduduk.nama,
                    nik: updatedPenduduk.nik
                }
            }
        });

    } catch (error) {
        console.error('Error assigning card:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal mendaftarkan kartu',
            error: error.message
        });
    }
});

// DELETE /api/kartu/unassign/:pendudukId - Hapus kartu dari penduduk
router.delete('/kartu/unassign/:pendudukId', async (req, res) => {
    try {
        const { pendudukId } = req.params;

        const penduduk = await prisma.penduduk.findUnique({
            where: { id: parseInt(pendudukId) }
        });

        if (!penduduk) {
            return res.status(404).json({
                success: false,
                message: 'Penduduk tidak ditemukan'
            });
        }

        if (!penduduk.uidKartu) {
            return res.status(400).json({
                success: false,
                message: 'Penduduk tidak memiliki kartu'
            });
        }

        const updatedPenduduk = await prisma.penduduk.update({
            where: { id: parseInt(pendudukId) },
            data: { uidKartu: null }
        });

        // Clear cache
        cache.del('all_kartu_data');

        console.log(`[KARTU UNASSIGN] Kartu ${penduduk.uidKartu} dihapus dari ${penduduk.nama}`);

        res.json({
            success: true,
            message: 'Kartu berhasil dihapus',
            data: {
                penduduk: updatedPenduduk.nama,
                removed_uid: penduduk.uidKartu
            }
        });

    } catch (error) {
        console.error('Error unassigning card:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal menghapus kartu',
            error: error.message
        });
    }
});

// GET /api/kartu/stats - Statistik kartu
router.get('/kartu/stats', async (req, res) => {
    try {
        const cacheKey = 'kartu_stats';
        const cachedStats = cache.get(cacheKey);

        if (cachedStats) {
            return res.json({
                success: true,
                data: cachedStats,
                source: 'cache'
            });
        }

        const totalPenduduk = await prisma.penduduk.count();
        const pendudukWithCard = await prisma.penduduk.count({
            where: { uidKartu: { not: null } }
        });

        const pendingCount = cache.keys().filter(key => key.startsWith('pending_card_')).length;

        const stats = {
            total_penduduk: totalPenduduk,
            dengan_kartu: pendudukWithCard,
            tanpa_kartu: totalPenduduk - pendudukWithCard,
            pending_registration: pendingCount,
            percentage_covered: totalPenduduk > 0 ? 
                Math.round((pendudukWithCard / totalPenduduk) * 100) : 0
        };

        cache.set(cacheKey, stats, 60); // Cache for 1 minute

        res.json({
            success: true,
            data: stats,
            source: 'database'
        });

    } catch (error) {
        console.error('Error fetching kartu stats:', error);
        res.status(500).json({
            success: false,
            message: 'Gagal mengambil statistik kartu',
            error: error.message
        });
    }
});

module.exports = router;