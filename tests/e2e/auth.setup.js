import { test as setup, expect } from '@playwright/test';
import { chromium } from 'playwright';

const adminAuthFile = 'tests/e2e/.auth/admin.json';
const userAuthFile = 'tests/e2e/.auth/user.json';

setup('authenticate as admin', async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  // First, ensure admin user exists by seeding
  // We'll use the existing demo credentials from seed.js
  await page.goto('http://localhost:3000/auth/login');
  
  // Fill login form
  await page.fill('input[name="email"]', 'admin@datadesaku.com');
  await page.fill('input[name="password"]', 'admin123');
  await page.click('button[type="submit"]');
  
  // Wait for redirect to admin dashboard
  await page.waitForURL('**/admin');
  
  // Verify we're logged in as admin
  await expect(page.locator('.badge')).toContainText('ADMIN');
  
  // Save storage state
  await page.context().storageState({ path: adminAuthFile });
  await browser.close();
});

setup('authenticate as user', async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.goto('http://localhost:3000/auth/login');
  
  await page.fill('input[name="email"]', 'user@datadesaku.com');
  await page.fill('input[name="password"]', 'user123');
  await page.click('button[type="submit"]');
  
  await page.waitForURL('**/dashboard');
  
  await page.context().storageState({ path: userAuthFile });
  await browser.close();
});