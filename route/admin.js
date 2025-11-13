const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');

const prisma = new PrismaClient();

// Admin pengajuan dashboard - Lihat semua pengajuan
router.get('/', ensureAuthenticated, ensureAdmin, async (req, res) => {
    try {
        // Ambil semua pengajuan dengan relasi user dan approvedBy
        const pengajuan = await prisma.pengajuanPenduduk.findMany({
            include: {
                user: {
                    select: {
                        id: true,
                        nama: true,
                        email: true
                    }
                },
                approvedBy: {
                    select: {
                        id: true,
                        nama: true,
                        email: true
                    }
                }
            },
            orderBy: [
                { status: 'asc' }, // PENDING dulu
                { createdAt: 'desc' } // Terbaru dulu
            ]
        });

        // Hitung statistik
        const stats = {
            pending: pengajuan.filter(p => p.status === 'PENDING').length,
            disetujui: pengajuan.filter(p => p.status === 'DISETUJUI').length,
            ditolak: pengajuan.filter(p => p.status === 'DITOLAK').length
        };

        res.render('admin/pengajuan', {
            title: 'Review Pengajuan - Admin DataDesaKu',
            user: req.user,
            pengajuan,
            stats,
            messages: req.flash()
        });

    } catch (error) {
        console.error('Error fetching pengajuan:', error);
        req.flash('error', 'Terjadi kesalahan saat memuat data pengajuan');
        res.redirect('/admin');
    }
});

// Approve pengajuan
router.post('/:id/approve', ensureAuthenticated, ensureAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        // Cek apakah pengajuan ada dan masih pending
        const pengajuan = await prisma.pengajuanPenduduk.findUnique({
            where: { id: parseInt(id) },
            include: {
                user: true
            }
        });

        if (!pengajuan) {
            req.flash('error', 'Pengajuan tidak ditemukan');
            return res.redirect('/admin/pengajuan');
        }

        if (pengajuan.status !== 'PENDING') {
            req.flash('error', 'Pengajuan sudah diproses sebelumnya');
            return res.redirect('/admin/pengajuan');
        }

        // Cek apakah NIK sudah terdaftar di tabel Penduduk
        const existingPenduduk = await prisma.penduduk.findUnique({
            where: { nik: pengajuan.nik }
        });

        if (existingPenduduk) {
            req.flash('error', 'NIK sudah terdaftar sebagai penduduk');
            return res.redirect('/admin/pengajuan');
        }

        // Gunakan transaction untuk approve dan create penduduk
        const result = await prisma.$transaction(async (tx) => {
            // 1. Update status pengajuan
            const updatedPengajuan = await tx.pengajuanPenduduk.update({
                where: { id: parseInt(id) },
                data: {
                    status: 'DISETUJUI',
                    approvedAt: new Date(),
                    approvedById: req.user.id
                }
            });

            // 2. Buat data penduduk baru dari pengajuan
            const newPenduduk = await tx.penduduk.create({
                data: {
                    nik: pengajuan.nik,
                    nama: pengajuan.nama,
                    tempatLahir: pengajuan.tempatLahir,
                    tanggalLahir: pengajuan.tanggalLahir,
                    jenisKelamin: pengajuan.jenisKelamin,
                    agama: pengajuan.agama,
                    statusPerkawinan: pengajuan.statusPerkawinan,
                    pekerjaan: pengajuan.pekerjaan,
                    alamat: pengajuan.alamat,
                    noTelepon: pengajuan.noTelepon,
                    namaAyah: pengajuan.namaAyah,
                    namaIbu: pengajuan.namaIbu,
                    foto: pengajuan.foto, // Transfer foto dari pengajuan
                    userId: pengajuan.userId // Menghubungkan dengan user yang mengajukan
                }
            });

            return { updatedPengajuan, newPenduduk };
        });

        req.flash('success', `Pengajuan atas nama ${pengajuan.nama} berhasil disetujui dan data penduduk telah dibuat`);
        res.redirect('/admin/pengajuan');

    } catch (error) {
        console.error('Error approving pengajuan:', error);
        
        if (error.code === 'P2002') {
            req.flash('error', 'NIK sudah terdaftar sebagai penduduk');
        } else {
            req.flash('error', 'Terjadi kesalahan saat menyetujui pengajuan');
        }
        
        res.redirect('/admin/pengajuan');
    }
});

// Reject pengajuan
router.post('/:id/reject', ensureAuthenticated, ensureAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { catatan } = req.body;

        // Cek apakah pengajuan ada dan masih pending
        const pengajuan = await prisma.pengajuanPenduduk.findUnique({
            where: { id: parseInt(id) }
        });

        if (!pengajuan) {
            req.flash('error', 'Pengajuan tidak ditemukan');
            return res.redirect('/admin/pengajuan');
        }

        if (pengajuan.status !== 'PENDING') {
            req.flash('error', 'Pengajuan sudah diproses sebelumnya');
            return res.redirect('/admin/pengajuan');
        }

        // Update status pengajuan menjadi ditolak
        await prisma.pengajuanPenduduk.update({
            where: { id: parseInt(id) },
            data: {
                status: 'DITOLAK',
                approvedAt: new Date(),
                approvedById: req.user.id,
                catatanAdmin: catatan || null
            }
        });

        req.flash('success', `Pengajuan atas nama ${pengajuan.nama} telah ditolak`);
        res.redirect('/admin/pengajuan');

    } catch (error) {
        console.error('Error rejecting pengajuan:', error);
        req.flash('error', 'Terjadi kesalahan saat menolak pengajuan');
        res.redirect('/admin/pengajuan');
    }
});

module.exports = router;