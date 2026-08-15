process.env.NODE_ENV = 'test';
process.env.PORT = '0'; // Random port
process.env.SESSION_SECRET = 'test-secret-key-for-jest';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'mysql://root:testpassword@localhost:3306/datadesaku_test';
process.env.IOT_API_KEY = 'test-iot-api-key';
