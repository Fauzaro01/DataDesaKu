const { logActivity } = require('../../lib/activityLog');

// Mock prisma
jest.mock('../../lib/prisma', () => ({
  activityLog: {
    create: jest.fn(),
  },
}));

const prisma = require('../../lib/prisma');

describe('ActivityLog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('logActivity should call prisma.activityLog.create with correct data', async () => {
    prisma.activityLog.create.mockResolvedValue({ id: 1 });

    await logActivity({
      userId: 1,
      action: 'CREATE',
      tableName: 'penduduk',
      recordId: '42',
      newValues: { nama: 'Test' },
      req: {
        ip: '127.0.0.1',
        headers: { 'user-agent': 'test-agent' },
      },
    });

    expect(prisma.activityLog.create).toHaveBeenCalledWith({
      data: {
        userId: 1,
        desaId: 1,
        action: 'CREATE',
        tableName: 'penduduk',
        recordId: '42',
        oldValues: null,
        newValues: JSON.stringify({ nama: 'Test' }),
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
      },
    });
  });

  test('logActivity should handle null values gracefully', async () => {
    prisma.activityLog.create.mockResolvedValue({ id: 2 });

    await logActivity({
      action: 'LOGIN',
      tableName: 'users',
    });

    expect(prisma.activityLog.create).toHaveBeenCalledWith({
      data: {
        userId: null,
        desaId: 1,
        action: 'LOGIN',
        tableName: 'users',
        recordId: null,
        oldValues: null,
        newValues: null,
        ipAddress: null,
        userAgent: null,
      },
    });
  });

  test('logActivity should not throw when prisma fails', async () => {
    prisma.activityLog.create.mockRejectedValue(new Error('DB Error'));

    // Should not throw
    await expect(logActivity({
      action: 'TEST',
      tableName: 'test',
    })).resolves.toBeUndefined();
  });
});
