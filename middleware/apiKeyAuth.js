/**
 * Middleware autentikasi API Key untuk endpoint IoT
 * IoT device harus menyertakan header: X-API-Key atau query param: api_key
 *
 * Set IOT_API_KEY di file .env
 */
const apiKeyAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;

  if (!process.env.IOT_API_KEY) {
    // Jika API key belum dikonfigurasi, tolak di production, warning di development
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({ success: false, message: 'API not configured', code: 'NOT_CONFIGURED' });
    }
    console.warn('[WARNING] IOT_API_KEY tidak dikonfigurasi di .env. API endpoint tidak terproteksi!');
    return next();
  }

  if (!apiKey) {
    return res.status(401).json({
      success: false,
      message:
        'API Key diperlukan. Sertakan header X-API-Key atau parameter api_key.',
      code: 'MISSING_API_KEY',
    });
  }

  if (apiKey !== process.env.IOT_API_KEY) {
    console.warn(
      `[SECURITY] Percobaan akses API dengan key tidak valid dari IP: ${req.ip}`,
    );
    return res.status(403).json({
      success: false,
      message: 'API Key tidak valid.',
      code: 'INVALID_API_KEY',
    });
  }

  next();
};

module.exports = { apiKeyAuth };
