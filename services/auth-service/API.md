# API Specification

## Overview

Auth Service API provides endpoints for user authentication, JWT token management, and MFA setup.

## Authentication

All endpoints marked with 🔒 require a valid JWT Bearer token in the Authorization header:

```
Authorization: Bearer <access_token>
```

Public endpoints (🌐) don't require authentication.

## Endpoints

### Authentication

#### Register User
🌐 **POST** `/auth/register`

Create a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "password": "SecurePassword123!",
  "deviceId": "optional-device-id"
}
```

**Response (201):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "message": "User registered successfully"
  }
}
```

**Error (409):**
```json
{
  "success": false,
  "statusCode": 409,
  "message": "User with this email already exists"
}
```

#### Login
🌐 **POST** `/auth/login`

Authenticate user with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "expiresIn": 900,
    "tokenType": "Bearer"
  }
}
```

**Error (401):**
```json
{
  "success": false,
  "statusCode": 401,
  "message": "Invalid email or password"
}
```

#### Refresh Token
🌐 **POST** `/auth/refresh`

Get a new access token using a refresh token.

**Request Body:**
```json
{
  "refreshToken": "eyJhbGc..."
}
```

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "expiresIn": 900,
    "tokenType": "Bearer"
  }
}
```

#### Logout
🔒 **POST** `/auth/logout`

Invalidate the current session.

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "message": "Logged out successfully"
  }
}
```

### MFA (Multi-Factor Authentication)

#### Setup MFA
🔒 **POST** `/auth/mfa/setup`

Initialize TOTP setup for the authenticated user.

**Request Body:**
```json
{
  "deviceName": "iPhone 13"
}
```

**Response (201):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "secret": "JBSWY3DPEBLW64TMMQQ",
    "qrCode": "data:image/png;base64,...",
    "backupCodes": ["code1", "code2", ...]
  }
}
```

#### Verify and Enable MFA
🔒 **POST** `/auth/mfa/verify`

Verify the TOTP code and enable MFA.

**Request Body:**
```json
{
  "code": "123456"
}
```

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "message": "MFA enabled successfully"
  }
}
```

#### Disable MFA
🔒 **POST** `/auth/mfa/disable`

Disable MFA for the authenticated user.

**Request Body:**
```json
{
  "code": "123456"
}
```

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "message": "MFA disabled successfully"
  }
}
```

### Sessions

#### Get Sessions
🔒 **GET** `/auth/sessions`

List all active sessions for the authenticated user.

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": [
    {
      "id": "session-uuid",
      "userId": "user-uuid",
      "deviceInfo": {
        "ip": "192.168.1.1",
        "userAgent": "Mozilla/5.0..."
      },
      "createdAt": "2024-01-01T12:00:00Z",
      "expiresAt": "2024-01-08T12:00:00Z",
      "isRevoked": false
    }
  ]
}
```

#### Revoke Session
🔒 **DELETE** `/auth/sessions/:id`

Revoke a specific session.

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "message": "Session revoked successfully"
  }
}
```

#### Revoke All Sessions
🔒 **DELETE** `/auth/sessions`

Revoke all sessions for the authenticated user.

**Response (200):**
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00Z",
  "data": {
    "message": "All sessions revoked successfully"
  }
}
```

### Health

#### Health Check
🌐 **GET** `/health`

Check service health and dependencies.

**Response (200):**
```json
{
  "status": "ok",
  "details": {
    "database": {
      "status": "up"
    },
    "memory_heap": {
      "status": "up"
    },
    "memory_rss": {
      "status": "up"
    }
  }
}
```

## Error Handling

All errors follow a consistent format:

```json
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2024-01-01T12:00:00Z",
  "message": "Error description",
  "path": "/api/v1/auth/login"
}
```

### HTTP Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (invalid token)
- `409` - Conflict (resource already exists)
- `500` - Internal Server Error

## Rate Limiting

Login endpoint has rate limiting:
- **5 attempts per minute** per IP/email combination
- **30-minute lockout** after 5 failed attempts

## Security Headers

Responses include security headers:
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`

## CORS

CORS is enabled for configured origins. Default allows all origins in development.

## Content Type

All requests and responses use `application/json` content type.
