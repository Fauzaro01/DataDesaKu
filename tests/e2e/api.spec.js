import { test, expect, request } from '@playwright/test';

test.describe('API Endpoints', () => {
  let apiContext;

  test.beforeAll(async () => {
    apiContext = await request.newContext({
      baseURL: 'http://localhost:3000',
      extraHTTPHeaders: {
        'X-API-Key': process.env.IOT_API_KEY || 'test-iot-api-key',
      },
    });
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });

  test.describe('Kartu API', () => {
    test('GET /api/kartu should return kartu data', async () => {
      const response = await apiContext.get('/api/kartu');
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('summary');
      expect(data.data).toHaveProperty('withCard');
      expect(data.data).toHaveProperty('withoutCard');
    });

    test('GET /api/kartu/stats should return stats', async () => {
      const response = await apiContext.get('/api/kartu/stats');
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('total_penduduk');
      expect(data.data).toHaveProperty('dengan_kartu');
      expect(data.data).toHaveProperty('tanpa_kartu');
      expect(data.data).toHaveProperty('percentage_covered');
    });

    test('GET /api/kartu/pending should return pending cards', async () => {
      const response = await apiContext.get('/api/kartu/pending');
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toBeInstanceOf(Array);
      expect(data.count).toBeDefined();
    });

    test('POST /api/kartu/scan without uid_kartu should return 400', async () => {
      const response = await apiContext.post('/api/kartu/scan', {
        data: {},
      });
      expect(response.status()).toBe(400);
      
      const data = await response.json();
      expect(data.success).toBe(false);
      expect(data.code).toBe('MISSING_UID');
    });

    test('POST /api/kartu/scan with invalid UID format should return 400', async () => {
      const response = await apiContext.post('/api/kartu/scan', {
        data: { uid_kartu: 'invalid' },
      });
      expect(response.status()).toBe(400);
      
      const data = await response.json();
      expect(data.success).toBe(false);
      expect(data.code).toBe('INVALID_UID_FORMAT');
    });
  });

  test.describe('Public API', () => {
    let publicApiContext;

    test.beforeAll(async () => {
      publicApiContext = await request.newContext({
        baseURL: 'http://localhost:3000',
      });
    });

    test('GET /api/penduduk should return public penduduk data', async () => {
      const response = await publicApiContext.get('/api/penduduk');
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('summary');
      expect(data.data).toHaveProperty('withCard');
      expect(data.data).toHaveProperty('withoutCard');
    });

    test('GET /api/user/profile without auth should return 401 or redirect', async () => {
      const response = await publicApiContext.get('/api/user/profile');
      // Should return 401 for unauthenticated API request
      expect([401, 403, 302]).toContain(response.status());
    });
  });

  test.describe('Dashboard API', () => {
    let adminApiContext;

    test.beforeAll(async () => {
      // Login as admin to get session
      const loginContext = await request.newContext({
        baseURL: 'http://localhost:3000',
      });
      
      const loginResponse = await loginContext.post('/auth/login', {
        form: {
          email: 'admin@datadesaku.com',
          password: 'admin123',
        },
      });
      
      const cookies = loginResponse.headers()['set-cookie'];
      adminApiContext = await request.newContext({
        baseURL: 'http://localhost:3000',
        extraHTTPHeaders: {
          Cookie: cookies || '',
        },
      });
    });

    test('GET /api/dashboard/stats should return dashboard stats', async () => {
      const response = await adminApiContext.get('/api/dashboard/stats');
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('totalPenduduk');
      expect(data.data).toHaveProperty('totalUsers');
      expect(data.data).toHaveProperty('pengajuan');
      expect(data.data).toHaveProperty('kartu');
    });

    test('GET /api/dashboard/charts should return chart data', async () => {
      const response = await adminApiContext.get('/api/dashboard/charts');
      expect(response.ok()).toBeTruthy();
      
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty('gender');
      expect(data.data).toHaveProperty('agama');
      expect(data.data).toHaveProperty('pekerjaan');
      expect(data.data).toHaveProperty('pengajuanTrend');
      expect(data.data).toHaveProperty('kartuByAgama');
      expect(data.data).toHaveProperty('userTrend');
    });
  });
});