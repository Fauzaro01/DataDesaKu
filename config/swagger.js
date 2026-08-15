const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'DataDesaKu API',
      version: '1.0.0',
      description: `
        DataDesaKu API Documentation

        Sistem pendataan dan manajemen data penduduk desa secara digital.

        ## Authentication
        - **Web Routes**: Session-based authentication (cookie)
        - **API Routes**: API Key header \`X-API-Key\` or query param \`api_key\`
        - **IoT Endpoints**: Require valid \`IOT_API_KEY\` environment variable

        ## Rate Limiting
        - Auth endpoints: 20 requests per 15 minutes
        - General API: 60 requests per minute
        - IoT Scan: 120 requests per minute

        ## Error Responses
        All API endpoints return consistent error format:
        \`\`\`json
        {
          "success": false,
          "message": "Error description",
          "code": "ERROR_CODE",
          "errors": [] // validation errors if applicable
        }
        \`\`\`

        ## WebSocket Events
        Real-time updates via Socket.IO:
        - \`card-scanned\` - RFID card scan events
        - \`card-assigned\` - Card assignment updates
        - \`card-registered-scan\` - Registered card scans
        - \`card-pending-scan\` - Pending card scans
      `,
      contact: {
        name: 'DataDesaKu Team',
        email: 'info@datadesaku.com',
        url: 'https://github.com/fauzaro01/DataDesaKu',
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server',
      },
      {
        url: 'https://api.datadesaku.com',
        description: 'Production server',
      },
    ],
    tags: [
      { name: 'Authentication', description: 'User authentication endpoints' },
      { name: 'Users', description: 'User profile management' },
      { name: 'Penduduk', description: 'Resident data management (Admin)' },
      { name: 'Pengajuan', description: 'Resident application management' },
      { name: 'Kartu', description: 'Digital ID card management' },
      { name: 'Info Desa', description: 'Village information management' },
      { name: 'Public', description: 'Public endpoints (no auth required)' },
    ],
    components: {
      securitySchemes: {
        sessionAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'connect.sid',
          description: 'Session cookie for web routes',
        },
        apiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
          description: 'API Key for IoT device authentication',
        },
        apiKeyQuery: {
          type: 'apiKey',
          in: 'query',
          name: 'api_key',
          description: 'API Key as query parameter (alternative)',
        },
      },
      schemas: {
        // Common responses
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Error description' },
            code: { type: 'string', example: 'VALIDATION_ERROR' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        // User schemas
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            nama: { type: 'string', example: 'John Doe' },
            role: { type: 'string', enum: ['ADMIN', 'USER'], example: 'USER' },
            isActive: { type: 'boolean', example: true },
            lastLogin: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        UserRegisterInput: {
          type: 'object',
          required: ['nama', 'email', 'password', 'confirmPassword'],
          properties: {
            nama: { type: 'string', maxLength: 100, example: 'John Doe' },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            password: { type: 'string', minLength: 6, example: 'password123' },
            confirmPassword: { type: 'string', minLength: 6, example: 'password123' },
          },
        },
        UserLoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'user@example.com' },
            password: { type: 'string', example: 'password123' },
          },
        },
        UserProfileUpdate: {
          type: 'object',
          required: ['nama', 'email'],
          properties: {
            nama: { type: 'string', maxLength: 100, example: 'John Doe' },
            email: { type: 'string', format: 'email', example: 'user@example.com' },
          },
        },
        UserPasswordChange: {
          type: 'object',
          required: ['currentPassword', 'newPassword', 'confirmPassword'],
          properties: {
            currentPassword: { type: 'string', example: 'oldpassword123' },
            newPassword: { type: 'string', minLength: 6, example: 'newpassword123' },
            confirmPassword: { type: 'string', minLength: 6, example: 'newpassword123' },
          },
        },
        ForgotPasswordInput: {
          type: 'object',
          required: ['email'],
          properties: {
            email: { type: 'string', format: 'email', example: 'user@example.com' },
          },
        },
        ResetPasswordInput: {
          type: 'object',
          required: ['newPassword', 'confirmPassword'],
          properties: {
            newPassword: { type: 'string', minLength: 6, example: 'newpassword123' },
            confirmPassword: { type: 'string', minLength: 6, example: 'newpassword123' },
          },
        },
        // Penduduk schemas
        Penduduk: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nik: { type: 'string', pattern: '^\\d{16}$', example: '3201010101010001' },
            nama: { type: 'string', example: 'John Doe' },
            tempatLahir: { type: 'string', example: 'Jakarta' },
            tanggalLahir: { type: 'string', format: 'date', example: '1990-01-01' },
            jenisKelamin: { type: 'string', enum: ['LAKI_LAKI', 'PEREMPUAN'], example: 'LAKI_LAKI' },
            agama: { type: 'string', enum: ['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU'], example: 'ISLAM' },
            statusPerkawinan: { type: 'string', enum: ['BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'], example: 'BELUM_MENIKAH' },
            pekerjaan: { type: 'string', example: 'Programmer' },
            alamat: { type: 'string', example: 'Jl. Merdeka No. 1, Jakarta' },
            noTelepon: { type: 'string', nullable: true, example: '081234567890' },
            namaAyah: { type: 'string', nullable: true, example: 'Ayah Doe' },
            namaIbu: { type: 'string', nullable: true, example: 'Ibu Doe' },
            uidKartu: { type: 'string', nullable: true, example: 'A1B2C3D4' },
            foto: { type: 'string', nullable: true, example: 'penduduk_abc123.jpg' },
            userId: { type: 'integer', nullable: true, example: 5 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            deletedAt: { type: 'string', format: 'date-time', nullable: true },
          },
        },
        PendudukCreateInput: {
          type: 'object',
          required: ['nik', 'nama', 'tempatLahir', 'tanggalLahir', 'jenisKelamin', 'agama', 'statusPerkawinan', 'pekerjaan', 'alamat'],
          properties: {
            nik: { type: 'string', pattern: '^\\d{16}$', example: '3201010101010001' },
            nama: { type: 'string', maxLength: 100, example: 'John Doe' },
            tempatLahir: { type: 'string', example: 'Jakarta' },
            tanggalLahir: { type: 'string', format: 'date', example: '1990-01-01' },
            jenisKelamin: { type: 'string', enum: ['LAKI_LAKI', 'PEREMPUAN'], example: 'LAKI_LAKI' },
            agama: { type: 'string', enum: ['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU'], example: 'ISLAM' },
            statusPerkawinan: { type: 'string', enum: ['BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'], example: 'BELUM_MENIKAH' },
            pekerjaan: { type: 'string', maxLength: 100, example: 'Programmer' },
            alamat: { type: 'string', maxLength: 500, example: 'Jl. Merdeka No. 1, Jakarta' },
            noTelepon: { type: 'string', example: '081234567890' },
            namaAyah: { type: 'string', maxLength: 100, example: 'Ayah Doe' },
            namaIbu: { type: 'string', maxLength: 100, example: 'Ibu Doe' },
            uidKartu: { type: 'string', pattern: '^[A-Fa-f0-9]{8,16}$', example: 'A1B2C3D4' },
          },
        },
        PendudukPublic: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nama: { type: 'string', example: 'John Doe' },
            alamat: { type: 'string', example: 'Jl. Merdeka No. 1, Jakarta' },
            jenisKelamin: { type: 'string', enum: ['LAKI_LAKI', 'PEREMPUAN'], example: 'LAKI_LAKI' },
            agama: { type: 'string', example: 'ISLAM' },
            pekerjaan: { type: 'string', example: 'Programmer' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        // Pengajuan schemas
        Pengajuan: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nik: { type: 'string', pattern: '^\\d{16}$', example: '3201010101010001' },
            nama: { type: 'string', example: 'John Doe' },
            alamat: { type: 'string', example: 'Jl. Merdeka No. 1, Jakarta' },
            umur: { type: 'integer', example: 30 },
            agama: { type: 'string', enum: ['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU'], example: 'ISLAM' },
            tanggalLahir: { type: 'string', format: 'date-time', example: '1990-01-01T00:00:00.000Z' },
            jenisKelamin: { type: 'string', enum: ['LAKI_LAKI', 'PEREMPUAN'], example: 'LAKI_LAKI' },
            pekerjaan: { type: 'string', example: 'Programmer' },
            statusPerkawinan: { type: 'string', enum: ['BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'], example: 'BELUM_MENIKAH' },
            tempatLahir: { type: 'string', example: 'Jakarta' },
            noTelepon: { type: 'string', nullable: true, example: '081234567890' },
            namaAyah: { type: 'string', nullable: true, example: 'Ayah Doe' },
            namaIbu: { type: 'string', nullable: true, example: 'Ibu Doe' },
            foto: { type: 'string', nullable: true, example: 'foto_abc123.jpg' },
            status: { type: 'string', enum: ['PENDING', 'DISETUJUI', 'DITOLAK'], example: 'PENDING' },
            catatanAdmin: { type: 'string', nullable: true, example: 'Data tidak lengkap' },
            userId: { type: 'integer', example: 5 },
            approvedById: { type: 'integer', nullable: true, example: 1 },
            approvedAt: { type: 'string', format: 'date-time', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            user: { $ref: '#/components/schemas/User' },
            approvedBy: { $ref: '#/components/schemas/User', nullable: true },
          },
        },
        PengajuanCreateInput: {
          type: 'object',
          required: ['nik', 'nama', 'alamat', 'tempatLahir', 'tanggalLahir', 'jenisKelamin', 'agama', 'statusPerkawinan', 'pekerjaan'],
          properties: {
            nik: { type: 'string', pattern: '^\\d{16}$', example: '3201010101010001' },
            nama: { type: 'string', maxLength: 100, example: 'John Doe' },
            alamat: { type: 'string', maxLength: 500, example: 'Jl. Merdeka No. 1, Jakarta' },
            tempatLahir: { type: 'string', example: 'Jakarta' },
            tanggalLahir: { type: 'string', format: 'date', example: '1990-01-01' },
            jenisKelamin: { type: 'string', enum: ['LAKI_LAKI', 'PEREMPUAN'], example: 'LAKI_LAKI' },
            agama: { type: 'string', enum: ['ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU'], example: 'ISLAM' },
            statusPerkawinan: { type: 'string', enum: ['BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'], example: 'BELUM_MENIKAH' },
            pekerjaan: { type: 'string', maxLength: 100, example: 'Programmer' },
            noTelepon: { type: 'string', example: '081234567890' },
            namaAyah: { type: 'string', maxLength: 100, example: 'Ayah Doe' },
            namaIbu: { type: 'string', maxLength: 100, example: 'Ibu Doe' },
          },
        },
        // Kartu schemas
        KartuScanRequest: {
          type: 'object',
          required: ['uid_kartu'],
          properties: {
            uid_kartu: { type: 'string', pattern: '^[A-Fa-f0-9]{8,16}$', example: 'A1B2C3D4' },
            device_id: { type: 'string', example: 'ESP8266-001' },
            timestamp: { type: 'string', format: 'date-time', example: '2024-01-01T12:00:00.000Z' },
          },
        },
        KartuAssignRequest: {
          type: 'object',
          required: ['uid_kartu', 'penduduk_id'],
          properties: {
            uid_kartu: { type: 'string', pattern: '^[A-Fa-f0-9]{8,16}$', example: 'A1B2C3D4' },
            penduduk_id: { type: 'integer', minimum: 1, example: 5 },
          },
        },
        KartuScanResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Kartu sudah terdaftar' },
            data: {
              type: 'object',
              properties: {
                uid_kartu: { type: 'string', example: 'A1B2C3D4' },
                status: { type: 'string', enum: ['registered', 'pending'], example: 'registered' },
                penduduk: { $ref: '#/components/schemas/Penduduk' },
              },
            },
            code: { type: 'string', enum: ['ALREADY_REGISTERED', 'PENDING_REGISTRATION', 'SCAN_ERROR'], example: 'ALREADY_REGISTERED' },
          },
        },
        KartuDataResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                summary: {
                  type: 'object',
                  properties: {
                    total: { type: 'integer', example: 100 },
                    withCard: { type: 'integer', example: 75 },
                    withoutCard: { type: 'integer', example: 25 },
                    percentage: { type: 'integer', example: 75 },
                  },
                },
                withCard: { type: 'array', items: { $ref: '#/components/schemas/Penduduk' } },
                withoutCard: { type: 'array', items: { $ref: '#/components/schemas/Penduduk' } },
              },
            },
            source: { type: 'string', enum: ['cache', 'database'], example: 'database' },
          },
        },
        KartuStatsResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                total_penduduk: { type: 'integer', example: 100 },
                dengan_kartu: { type: 'integer', example: 75 },
                tanpa_kartu: { type: 'integer', example: 25 },
                pending_registration: { type: 'integer', example: 2 },
                percentage_covered: { type: 'integer', example: 75 },
              },
            },
          },
        },
        PendingCardResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  uid_kartu: { type: 'string', example: 'A1B2C3D4' },
                  device_id: { type: 'string', nullable: true, example: 'ESP8266-001' },
                  timestamp: { type: 'string', format: 'date-time' },
                  scanned_at: { type: 'string', format: 'date-time' },
                },
              },
            },
            count: { type: 'integer', example: 2 },
          },
        },
        // Info Desa schemas
        InfoDesa: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            namaDesa: { type: 'string', example: 'Desa Sukamaju' },
            kecamatan: { type: 'string', example: 'Cibinong' },
            kabupaten: { type: 'string', example: 'Bogor' },
            provinsi: { type: 'string', example: 'Jawa Barat' },
            kodePos: { type: 'string', nullable: true, example: '16911' },
            kepalaDesa: { type: 'string', example: 'Bpk. Ahmad' },
            alamatKantor: { type: 'string', example: 'Jl. Raya Sukamaju No. 1' },
            noTelepon: { type: 'string', nullable: true, example: '021-1234567' },
            email: { type: 'string', format: 'email', nullable: true, example: 'info@desasukamaju.id' },
            website: { type: 'string', format: 'uri', nullable: true, example: 'https://desasukamaju.id' },
            deskripsi: { type: 'string', nullable: true, example: 'Desa yang indah dan makmur' },
            luasWilayah: { type: 'string', nullable: true, example: '10.5 km²' },
            jumlahDusun: { type: 'integer', nullable: true, example: 5 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        InfoDesaInput: {
          type: 'object',
          required: ['namaDesa', 'kecamatan', 'kabupaten', 'provinsi', 'kepalaDesa', 'alamatKantor'],
          properties: {
            namaDesa: { type: 'string', example: 'Desa Sukamaju' },
            kecamatan: { type: 'string', example: 'Cibinong' },
            kabupaten: { type: 'string', example: 'Bogor' },
            provinsi: { type: 'string', example: 'Jawa Barat' },
            kodePos: { type: 'string', example: '16911' },
            kepalaDesa: { type: 'string', example: 'Bpk. Ahmad' },
            alamatKantor: { type: 'string', example: 'Jl. Raya Sukamaju No. 1' },
            noTelepon: { type: 'string', example: '021-1234567' },
            email: { type: 'string', format: 'email', example: 'info@desasukamaju.id' },
            website: { type: 'string', format: 'uri', example: 'https://desasukamaju.id' },
            deskripsi: { type: 'string', example: 'Desa yang indah dan makmur' },
            luasWilayah: { type: 'string', example: '10.5 km²' },
            jumlahDusun: { type: 'integer', minimum: 0, example: 5 },
          },
        },
        // Public Penduduk List Response
        PendudukListResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                penduduk: { type: 'array', items: { $ref: '#/components/schemas/PendudukPublic' } },
                total: { type: 'integer', example: 100 },
                currentPage: { type: 'integer', example: 1 },
                totalPages: { type: 'integer', example: 5 },
              },
            },
          },
        },
      },
    },
    security: [
      { sessionAuth: [] },
      { apiKeyAuth: [] },
      { apiKeyQuery: [] },
    ],
  },
  apis: [
    './route/*.js',
    './lib/services/*.js',
  ],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;