## Summary

This PR introduces **major enhancements** to DataDesaKu with 23 commits across 111 files.

### 🎯 Key Features Added

| Feature | Description |
|---------|-------------|
| **PWA Support** | Service Worker, manifest, install prompt, offline caching, push notifications |
| **Multi-Desa (SaaS-ready)** | Desa model with desaId FKs on all tables, updated seed |
| **GDPR Compliance** | Data export, anonymization (Right to Erasure), retention policy, audit trail |
| **Advanced Search** | Meilisearch integration with filters, facets, suggestions, DB fallback |
| **Real-time Dashboard** | Chart.js charts + WebSocket live updates |
| **E2E Testing** | Playwright with auth setup, admin/user flows, API tests |
| **API Documentation** | Swagger/OpenAPI 3.0 auto-generated specs |
| **Rate Limiting** | Redis-backed sliding window per user/IP/API key |
| **Structured Logging** | Pino with request ID, redaction, file output |
| **Multi-Desa** | Desa model with FKs on all tables |

### 🔒 Security & Quality
- CSRF protection on all forms
- XSS fix in forgot password
- API key guard in production
- Input validation (express-validator)
- Graceful shutdown handler
- Session cookie hardening

### 📦 Statistics
- **23 commits**
- **111 files changed**
- **+11,831 / -5,143 lines**
- **19 unit tests passing**
- **E2E tests with Playwright**
- **Lint clean**