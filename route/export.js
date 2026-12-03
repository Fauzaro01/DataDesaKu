const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { ensureAuthenticated, ensureAdmin } = require('../config/passport');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const { userLimiter } = require('../middleware/rateLimiter');

// Export penduduk as PDF
router.get('/penduduk/pdf', ensureAuthenticated, ensureAdmin, userLimiter, async (req, res) => {
  try {
    const penduduk = await prisma.penduduk.findMany({
      where: { deletedAt: null },
      orderBy: { nama: 'asc' },
      include: { user: { select: { nama: true, email: true } } },
    });

    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
      info: {
        Title: 'Data Penduduk Desa',
        Author: 'DataDesaKu',
        Subject: 'Export Data Penduduk',
      },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=data-penduduk.pdf');
    doc.pipe(res);

    // Header
    doc.fontSize(20).font('Helvetica-Bold').text('Data Penduduk Desa', { align: 'center' });
    doc.fontSize(10).font('Helvetica').text(`Diekspor pada: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, { align: 'center' });
    doc.moveDown(1.5);

    // Table header
    const tableTop = doc.y;
    const colWidths = [30, 120, 100, 80, 80, 80];
    const headers = ['No', 'Nama', 'NIK', 'Jenis Kelamin', 'Agama', 'Pekerjaan'];

    let x = 50;
    doc.rect(50, tableTop - 5, 495, 25).fill('#0ea5e9');
    headers.forEach((header, i) => {
      doc.fontSize(9).font('Helvetica-Bold').fillColor('white').text(header, x + 5, tableTop, { width: colWidths[i] - 10 });
      x += colWidths[i];
    });
    doc.fillColor('black');

    // Table rows
    let y = tableTop + 25;
    penduduk.forEach((p, index) => {
      if (y > 750) {
        doc.addPage();
        y = 50;
      }

      x = 50;
      const row = [
        String(index + 1),
        p.nama,
        p.nik,
        p.jenisKelamin === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan',
        p.agama,
        p.pekerjaan,
      ];

      // Alternate row background
      if (index % 2 === 0) {
        doc.rect(50, y - 5, 495, 20).fill('#f0f9ff');
      }

      row.forEach((cell, i) => {
        doc.fontSize(8).font('Helvetica').fillColor('black').text(cell, x + 5, y, { width: colWidths[i] - 10 });
        x += colWidths[i];
      });

      y += 20;
    });

    // Footer
    doc.fontSize(8).font('Helvetica').fillColor('#64748b').text(`Total: ${penduduk.length} penduduk`, 50, y + 20);

    doc.end();
  } catch (error) {
    console.error('Error exporting PDF:', error);
    res.status(500).json({ success: false, message: 'Gagal mengekspor PDF' });
  }
});

// Export penduduk as Excel
router.get('/penduduk/excel', ensureAuthenticated, ensureAdmin, userLimiter, async (req, res) => {
  try {
    const penduduk = await prisma.penduduk.findMany({
      where: { deletedAt: null },
      orderBy: { nama: 'asc' },
      include: { user: { select: { nama: true, email: true } } },
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Data Penduduk');

    // Header row
    worksheet.columns = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'NIK', key: 'nik', width: 20 },
      { header: 'Nama', key: 'nama', width: 25 },
      { header: 'Tempat Lahir', key: 'tempatLahir', width: 15 },
      { header: 'Tanggal Lahir', key: 'tanggalLahir', width: 15 },
      { header: 'Jenis Kelamin', key: 'jenisKelamin', width: 15 },
      { header: 'Agama', key: 'agama', width: 12 },
      { header: 'Status Perkawinan', key: 'statusPerkawinan', width: 18 },
      { header: 'Pekerjaan', key: 'pekerjaan', width: 20 },
      { header: 'Alamat', key: 'alamat', width: 30 },
      { header: 'No. Telepon', key: 'noTelepon', width: 15 },
      { header: 'Nama Ayah', key: 'namaAyah', width: 20 },
      { header: 'Nama Ibu', key: 'namaIbu', width: 20 },
      { header: 'UID Kartu', key: 'uidKartu', width: 18 },
      { header: 'Akun User', key: 'userNama', width: 20 },
    ];

    // Style header
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0EA5E9' } };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

    // Data rows
    penduduk.forEach((p, index) => {
      worksheet.addRow({
        no: index + 1,
        nik: p.nik,
        nama: p.nama,
        tempatLahir: p.tempatLahir,
        tanggalLahir: new Date(p.tanggalLahir).toLocaleDateString('id-ID'),
        jenisKelamin: p.jenisKelamin === 'LAKI_LAKI' ? 'Laki-laki' : 'Perempuan',
        agama: p.agama,
        statusPerkawinan: p.statusPerkawinan,
        pekerjaan: p.pekerjaan,
        alamat: p.alamat,
        noTelepon: p.noTelepon || '-',
        namaAyah: p.namaAyah || '-',
        namaIbu: p.namaIbu || '-',
        uidKartu: p.uidKartu || '-',
        userNama: p.user ? p.user.nama : '-',
      });
    });

    // Alternate row colors
    for (let i = 2; i <= penduduk.length + 1; i++) {
      if (i % 2 === 0) {
        worksheet.getRow(i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F9FF' } };
      }
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=data-penduduk.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error exporting Excel:', error);
    res.status(500).json({ success: false, message: 'Gagal mengekspor Excel' });
  }
});

module.exports = router;
