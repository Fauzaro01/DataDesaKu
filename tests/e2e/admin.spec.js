import { test, expect } from '@playwright/test';

test.describe('Admin Dashboard', () => {
  test.use({ storageState: 'tests/e2e/.auth/admin.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/admin');
  });

  test('should load admin dashboard with stats', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Dashboard Admin');
    await expect(page.locator('#stat-total-penduduk')).toBeVisible();
    await expect(page.locator('#stat-pengajuan-pending')).toBeVisible();
    await expect(page.locator('#stat-pengajuan-disetujui')).toBeVisible();
    await expect(page.locator('#stat-penduduk-dengan-kartu')).toBeVisible();
  });

  test('should display charts on dashboard', async ({ page }) => {
    await expect(page.locator('#genderChart')).toBeVisible();
    await expect(page.locator('#agamaChart')).toBeVisible();
    await expect(page.locator('#pekerjaanChart')).toBeVisible();
    await expect(page.locator('#pengajuanTrendChart')).toBeVisible();
    await expect(page.locator('#kartuByAgamaChart')).toBeVisible();
    await expect(page.locator('#userTrendChart')).toBeVisible();
  });

  test('should navigate to quick action links', async ({ page }) => {
    await page.click('a[href="/admin/penduduk"]');
    await expect(page).toHaveURL('/admin/penduduk');

    await page.goto('/admin');
    await page.click('a[href="/admin/pengajuan"]');
    await expect(page).toHaveURL('/admin/pengajuan');

    await page.goto('/admin');
    await page.click('a[href="/admin/kartu"]');
    await expect(page).toHaveURL('/admin/kartu');

    await page.goto('/admin');
    await page.click('a[href="/admin/info-desa"]');
    await expect(page).toHaveURL('/admin/info-desa');
  });
});

test.describe('Admin Penduduk Management', () => {
  test.use({ storageState: 'tests/e2e/.auth/admin.json' });

  test('should list penduduk', async ({ page }) => {
    await page.goto('/admin/penduduk');
    await expect(page.locator('h1')).toContainText('Data Penduduk');
    await expect(page.locator('a[href="/admin/penduduk/tambah"]')).toBeVisible();
  });

  test('should search penduduk', async ({ page }) => {
    await page.goto('/admin/penduduk');
    await page.fill('input[name="search"]', 'test');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/search=test/);
  });

  test('should navigate to add penduduk page', async ({ page }) => {
    await page.goto('/admin/penduduk');
    await page.click('a[href="/admin/penduduk/tambah"]');
    await expect(page).toHaveURL('/admin/penduduk/tambah');
    await expect(page.locator('input[name="nik"]')).toBeVisible();
    await expect(page.locator('input[name="nama"]')).toBeVisible();
    await expect(page.locator('select[name="jenisKelamin"]')).toBeVisible();
    await expect(page.locator('select[name="agama"]')).toBeVisible();
  });

  test('should validate NIK format on add', async ({ page }) => {
    await page.goto('/admin/penduduk/tambah');
    await page.fill('input[name="nik"]', '123'); // Too short
    await page.fill('input[name="nama"]', 'Test');
    await page.fill('input[name="tempatLahir"]', 'Jakarta');
    await page.fill('input[name="tanggalLahir"]', '1990-01-01');
    await page.selectOption('select[name="jenisKelamin"]', 'LAKI_LAKI');
    await page.selectOption('select[name="agama"]', 'ISLAM');
    await page.selectOption('select[name="statusPerkawinan"]', 'BELUM_MENIKAH');
    await page.fill('input[name="pekerjaan"]', 'Programmer');
    await page.fill('textarea[name="alamat"]', 'Jl. Test');
    await page.click('button[type="submit"]');
    await expect(page.locator('.flash-error')).toContainText('16 digit');
  });
});

test.describe('Admin Pengajuan Management', () => {
  test.use({ storageState: 'tests/e2e/.auth/admin.json' });

  test('should list pengajuan with stats', async ({ page }) => {
    await page.goto('/admin/pengajuan');
    await expect(page.locator('h1')).toContainText('Review Pengajuan');
    await expect(page.locator('.stat-card')).toHaveCount(3);
    await expect(page.locator('input[name="search"]')).toBeVisible();
    await expect(page.locator('select[name="status"]')).toBeVisible();
  });

  test('should filter pengajuan by status', async ({ page }) => {
    await page.goto('/admin/pengajuan');
    await page.selectOption('select[name="status"]', 'PENDING');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/status=PENDING/);
  });

  test('should search pengajuan', async ({ page }) => {
    await page.goto('/admin/pengajuan');
    await page.fill('input[name="search"]', 'test');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/search=test/);
  });
});

test.describe('Admin Kartu Management', () => {
  test.use({ storageState: 'tests/e2e/.auth/admin.json' });

  test('should display kartu stats', async ({ page }) => {
    await page.goto('/admin/kartu');
    await expect(page.locator('h1')).toContainText('Manajemen Kartu Penduduk');
    await expect(page.locator('.stat-card')).toHaveCount(4);
  });

  test('should show tabs for berkelah and belum kartu', async ({ page }) => {
    await page.goto('/admin/kartu');
    await expect(page.locator('#tabBtn1')).toBeVisible();
    await expect(page.locator('#tabBtn2')).toBeVisible();
    await expect(page.locator('#tab1')).toBeVisible();
    await expect(page.locator('#tab2')).toBeHidden();
  });

  test('should switch between tabs', async ({ page }) => {
    await page.goto('/admin/kartu');
    await page.click('#tabBtn2');
    await expect(page.locator('#tab2')).toBeVisible();
    await expect(page.locator('#tab1')).toBeHidden();
    await page.click('#tabBtn1');
    await expect(page.locator('#tab1')).toBeVisible();
  });
});

test.describe('Admin Info Desa', () => {
  test.use({ storageState: 'tests/e2e/.auth/admin.json' });

  test('should load info desa page', async ({ page }) => {
    await page.goto('/admin/info-desa');
    await expect(page.locator('h1')).toContainText('Informasi Desa');
    await expect(page.locator('input[name="namaDesa"]')).toBeVisible();
    await expect(page.locator('input[name="kepalaDesa"]')).toBeVisible();
    await expect(page.locator('textarea[name="alamatKantor"]')).toBeVisible();
  });

  test('should save info desa', async ({ page }) => {
    await page.goto('/admin/info-desa');
    await page.fill('input[name="namaDesa"]', 'Desa Test E2E');
    await page.fill('input[name="kecamatan"]', 'Test');
    await page.fill('input[name="kabupaten"]', 'Test');
    await page.fill('input[name="provinsi"]', 'Test');
    await page.fill('input[name="kepalaDesa"]', 'Kepala Test');
    await page.fill('textarea[name="alamatKantor"]', 'Jl. Test');
    await page.click('button[type="submit"]');
    await expect(page.locator('.flash-success')).toBeVisible();
  });
});

test.describe('User Profile', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' });

  test('should load user profile', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.locator('h1')).toContainText('Profil Saya');
    await expect(page.locator('input[name="nama"]')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });

  test('should update profile', async ({ page }) => {
    await page.goto('/profile');
    await page.fill('input[name="nama"]', 'Updated Name');
    await page.fill('input[name="email"]', 'updated@example.com');
    await page.click('button[type="submit"]');
    await expect(page.locator('.flash-success')).toBeVisible();
  });

  test('should change password', async ({ page }) => {
    await page.goto('/profile');
    await page.fill('input[name="currentPassword"]', 'user123');
    await page.fill('input[name="newPassword"]', 'newpassword123');
    await page.fill('input[name="confirmPassword"]', 'newpassword123');
    await page.click('#pwBtn');
    await expect(page.locator('.flash-success')).toContainText('berhasil diubah');
  });
});

test.describe('Pengajuan User Flow', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' });

  test('should load pengajuan form', async ({ page }) => {
    await page.goto('/pengajuan');
    await expect(page.locator('h1')).toContainText('Pengajuan Kependudukan');
  });

  test('should show step indicators', async ({ page }) => {
    await page.goto('/pengajuan');
    await expect(page.locator('#step1ind')).toBeVisible();
    await expect(page.locator('#step2ind')).toBeVisible();
    await expect(page.locator('#step3ind')).toBeVisible();
  });

  test('should navigate through steps', async ({ page }) => {
    await page.goto('/pengajuan');
    await page.click('button:has-text("Selanjutnya")');
    await expect(page.locator('#step2')).toBeVisible();
    await expect(page.locator('#step1')).toBeHidden();
    await page.click('button:has-text("Kembali")');
    await expect(page.locator('#step1')).toBeVisible();
  });
});