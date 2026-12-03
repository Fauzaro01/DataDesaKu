import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should redirect to login when accessing protected route', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL('/auth/login');
  });

  test('should display login page', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.locator('h1')).toContainText('Selamat Datang Kembali');
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should display register page', async ({ page }) => {
    await page.goto('/auth/register');
    await expect(page.locator('h1')).toContainText('Buat Akun Baru');
    await expect(page.locator('input[name="nama"]')).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.locator('input[name="confirmPassword"]')).toBeVisible();
  });

  test('should show validation error for invalid email on login', async ({ page }) => {
    await page.goto('/auth/login');
    await page.fill('input[name="email"]', 'invalid-email');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page.locator('.flash-error')).toBeVisible();
  });

  test('should show validation error for short password on register', async ({ page }) => {
    await page.goto('/auth/register');
    await page.fill('input[name="nama"]', 'Test User');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', '123');
    await page.fill('input[name="confirmPassword"]', '123');
    await page.click('button[type="submit"]');
    await expect(page.locator('.flash-error')).toContainText('6 karakter');
  });

  test('should show validation error for password mismatch on register', async ({ page }) => {
    await page.goto('/auth/register');
    await page.fill('input[name="nama"]', 'Test User');
    await page.fill('input[name="email"]', 'test@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.fill('input[name="confirmPassword"]', 'different');
    await page.click('button[type="submit"]');
    await expect(page.locator('.flash-error')).toContainText('tidak cocok');
  });
});

test.describe('Public Pages', () => {
  test('should load home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Kelola Data Penduduk');
    await expect(page.locator('a[href="/auth/login"]')).toBeVisible();
    await expect(page.locator('a[href="/auth/register"]')).toBeVisible();
  });

  test('should load public penduduk page', async ({ page }) => {
    await page.goto('/penduduk');
    await expect(page.locator('h1')).toContainText('Data Penduduk');
    await expect(page.locator('input[name="search"]')).toBeVisible();
    await expect(page.locator('select[name="agama"]')).toBeVisible();
    await expect(page.locator('select[name="jenisKelamin"]')).toBeVisible();
  });

  test('should load tentang desa page', async ({ page }) => {
    await page.goto('/tentang-desa');
    await expect(page.locator('h1')).toContainText('Tentang Desa');
  });

  test('should search penduduk', async ({ page }) => {
    await page.goto('/penduduk');
    await page.fill('input[name="search"]', 'test');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/search=test/);
  });

  test('should filter by agama', async ({ page }) => {
    await page.goto('/penduduk');
    await page.selectOption('select[name="agama"]', 'ISLAM');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/agama=ISLAM/);
  });

  test('should filter by jenis kelamin', async ({ page }) => {
    await page.goto('/penduduk');
    await page.selectOption('select[name="jenisKelamin"]', 'LAKI_LAKI');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/jenisKelamin=LAKI_LAKI/);
  });
});