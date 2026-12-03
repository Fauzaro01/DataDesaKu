# DataDesaKu API Documentation

## Base URL

```
http://localhost:3000
```

## Authentication

DataDesaKu uses two authentication methods:

### 1. Session-based Authentication (Web)
- Cookie-based session after login
- Used for web interface routes

### 2. API Key Authentication (IoT)
- Header: `X-API-Key: your-api-key`
- Or Query parameter: `?apiKey=your-api-key`
- Used for IoT device endpoints

---

## Public Endpoints

### Get All Residents (Public)

```http
GET /api/penduduk
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search by name or NIK

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "nik": "3201010101990001",
      "nama": "John Doe",
      "alamat": "Jl. Contoh No. 123",
      "jenisKelamin": "LAKI_LAKI",
      "agama": "ISLAM",
      "pekerjaan": "Wiraswasta"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

### Get Resident by ID

```http
GET /api/penduduk/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "nik": "3201010101990001",
    "nama": "John Doe",
    "alamat": "Jl. Contoh No. 123",
    "tempatLahir": "Jakarta",
    "tanggalLahir": "1990-01-01T00:00:00.000Z",
    "jenisKelamin": "LAKI_LAKI",
    "agama": "ISLAM",
    "statusPerkawinan": "KAWIN",
    "pekerjaan": "Wiraswasta",
    "noTelepon": "081234567890"
  }
}
```

---

## Authenticated Endpoints (Requires Login)

### Get Current User Profile

```http
GET /api/user/profile
```

**Headers:**
- Cookie: `connect.sid=...` (auto-sent by browser)

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "email": "admin@example.com",
    "nama": "Admin User",
    "role": "ADMIN",
    "isActive": true,
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

---

## IoT Endpoints (Requires API Key)

### Scan RFID Card

```http
POST /api/scan-kartu
```

**Headers:**
- `X-API-Key: your-iot-api-key`
- `Content-Type: application/json`

**Request Body:**
```json
{
  "uid": "A1:B2:C3:D4"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Kartu ditemukan",
  "data": {
    "nik": "3201010101990001",
    "nama": "John Doe",
    "alamat": "Jl. Contoh No. 123"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Kartu tidak terdaftar"
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Invalid input data",
  "errors": [
    {
      "field": "nik",
      "message": "NIK must be 16 digits"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Resource not found"
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "message": "Rate limit exceeded. Please try again later."
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error",
  "error": "Error details (only in development mode)"
}
```

---

## Rate Limits

| Endpoint Type | Rate Limit |
|---------------|------------|
| Auth endpoints (login/register) | 20 requests / 15 minutes |
| Public API | 60 requests / 1 minute |
| IoT Scan | 120 requests / 1 minute |

---

## Example Usage

### cURL

```bash
# Get all residents
curl http://localhost:3000/api/penduduk

# Get specific resident
curl http://localhost:3000/api/penduduk/1

# IoT: Scan card
curl -X POST http://localhost:3000/api/scan-kartu \
  -H "X-API-Key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"uid": "A1:B2:C3:D4"}'
```

### JavaScript (Fetch API)

```javascript
// Get all residents
fetch('http://localhost:3000/api/penduduk')
  .then(res => res.json())
  .then(data => console.log(data));

// IoT: Scan card
fetch('http://localhost:3000/api/scan-kartu', {
  method: 'POST',
  headers: {
    'X-API-Key': 'your-api-key',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ uid: 'A1:B2:C3:D4' })
})
  .then(res => res.json())
  .then(data => console.log(data));
```

### Arduino (ESP8266)

```cpp
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>

WiFiClient wifiClient;
HTTPClient http;

String uid = "A1:B2:C3:D4";
String apiKey = "your-api-key";
String endpoint = "http://192.168.1.100:3000/api/scan-kartu";

http.begin(wifiClient, endpoint);
http.addHeader("Content-Type", "application/json");
http.addHeader("X-API-Key", apiKey);

String payload = "{\"uid\":\"" + uid + "\"}";
int httpCode = http.POST(payload);

if (httpCode > 0) {
  String response = http.getString();
  Serial.println(response);
}

http.end();
```

---

For more information, see [README.md](../../README.md)
