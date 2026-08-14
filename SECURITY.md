# Security Policy

## 🔒 Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.0.x   | :white_check_mark: |
| < 1.0   | :x:                |

## 🛡️ Security Features

DataDesaKu implements multiple security layers:

### Authentication & Authorization
- ✅ bcryptjs password hashing (cost factor 10)
- ✅ Session-based authentication via express-session
- ✅ HTTP-only secure cookies
- ✅ Role-based access control (RBAC): Admin, Operator, Warga
- ✅ CSRF protection

### API Security
- ✅ Rate limiting (100 requests/15min per IP)
- ✅ API key authentication untuk IoT devices
- ✅ Input validation & sanitization
- ✅ Helmet.js security headers

### Data Protection
- ✅ Prisma ORM (SQL injection prevention)
- ✅ File upload validation (type, size limits)
- ✅ Environment variable protection (.env not tracked)
- ✅ Activity logging untuk audit trail

### Network Security
- ✅ HTTPS recommended untuk production
- ✅ Secure session configuration
- ✅ CORS configuration

## 🚨 Reporting a Vulnerability

**JANGAN membuat public GitHub issue untuk security vulnerabilities.**

### Reporting Process

1. **Email:** Kirim detail vulnerability ke **fauzaro01@gmail.com** dengan subject:
   ```
   [SECURITY] DataDesaKu Vulnerability Report
   ```

2. **Include:**
   - Deskripsi vulnerability
   - Steps to reproduce
   - Potential impact (CVSS score jika ada)
   - Proof of concept (jika aman untuk dibagikan)
   - Affected versions
   - Suggested fix (optional)

3. **Response Time:**
   - Initial response: **48 hours**
   - Status update: **7 days**
   - Fix & disclosure: **30-90 days** (tergantung severity)

### What to Expect

1. **Acknowledgment:** Kami confirm receipt dalam 48 jam
2. **Assessment:** Team evaluasi severity & impact
3. **Fix Development:** Patch dikembangkan & tested
4. **Disclosure:**
   - Private fix release ke affected users
   - Public disclosure setelah majority users patched
   - Credit to reporter (jika diinginkan)

### Responsible Disclosure

Kami mengikuti prinsip **responsible disclosure**:
- Give us reasonable time to fix (30-90 days)
- Jangan exploit vulnerability
- Jangan disclose publicly sebelum patch released

## 🏆 Security Researchers

Kami appreciate security researchers yang melapor secara responsible:
- Public acknowledgment (jika diinginkan)
- Listed di SECURITY.md contributors
- Swag/merchandise (untuk critical findings)

### Hall of Fame
<!-- Researchers akan ditambahkan disini -->
No security reports received yet.

## 🔧 Security Best Practices for Deployment

### Environment Variables
```bash
# NEVER commit .env to repository
# Use strong, random secrets (32+ characters)
SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
IOT_API_KEY=$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")
```

### Database Security
```sql
-- Create dedicated database user (jangan pakai root)
CREATE USER 'datadesaku'@'localhost' IDENTIFIED BY 'strong_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON datadesaku.* TO 'datadesaku'@'localhost';
FLUSH PRIVILEGES;
```

### HTTPS Configuration
```javascript
// Always use HTTPS in production
// Set secure cookies
app.use(session({
  secret: process.env.SESSION_SECRET,
  cookie: {
    secure: true,      // HTTPS only
    httpOnly: true,    // No JS access
    sameSite: 'strict', // CSRF protection
    maxAge: 24*60*60*1000
  }
}));
```

### File Upload Security
```javascript
// Validate file types
const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
// Limit file size
const maxSize = 5 * 1024 * 1024; // 5MB
// Sanitize filenames
// Store outside webroot if possible
```

### Rate Limiting
```javascript
// Already implemented, but adjust for production
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // per IP
});
```

### Dependency Security
```bash
# Regular security audits
npm audit
npm audit fix

# Check outdated packages
npm outdated

# Use npm-check-updates
npx npm-check-updates -u
```

## 🚫 Known Limitations

### Current Scope
- Single-server deployment (no distributed auth yet)
- Session stored in memory (use Redis for production)
- File uploads stored locally (consider S3/cloud storage)

### Out of Scope
- DDoS attacks (requires infrastructure-level mitigation)
- Physical security
- Social engineering
- Third-party dependencies vulnerabilities (reported upstream)

## 📋 Security Checklist untuk Production

- [ ] Generate strong SESSION_SECRET & IOT_API_KEY
- [ ] Enable HTTPS (Let's Encrypt recommended)
- [ ] Setup firewall rules (allow only 80/443)
- [ ] Configure database user with minimal privileges
- [ ] Enable MySQL binary logging untuk audit
- [ ] Setup automated backups (daily)
- [ ] Configure log rotation
- [ ] Setup monitoring & alerts (Sentry, Datadog, etc.)
- [ ] Regular security updates (`npm audit`)
- [ ] Disable unnecessary services
- [ ] Setup fail2ban atau equivalent
- [ ] Configure Content Security Policy (CSP)
- [ ] Enable HTTP Strict Transport Security (HSTS)

## 🔗 Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Prisma Security](https://www.prisma.io/docs/concepts/components/prisma-client/security)

## 📞 Contact

- **Security Email:** fauzaro01@gmail.com
- **PGP Key:** [Coming soon]
- **Response Time:** 48 hours

## 📜 Policy Updates

Policy ini dapat diupdate sewaktu-waktu. Last updated: **August 14, 2026**

---

**Security is a shared responsibility. Thank you for helping keep DataDesaKu secure! 🛡️**
