# Cross-App SSO Implementation Guide

## Overview

This implementation enables Single Sign-On (SSO) across all services in the Siged ecosystem using:
- **Shared Redis Session Store** - Centralized session management
- **Session Cookie Domain** - Shared authentication across subdomains
- **Session Validation API** - Services can validate sessions independently
- **CORS Configuration** - Secure cross-origin authentication

## Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Frontend  │      │ Auth Service│      │ User Service│
│  (Port 3000)│─────▶│ (Port 3001) │◀─────│ (Port 3002) │
└─────────────┘      └─────────────┘      └─────────────┘
       │                     │                     │
       │                     ▼                     │
       │              ┌─────────────┐             │
       └─────────────▶│    Redis    │◀────────────┘
                      │  (Port 6379)│
                      └─────────────┘
```

## What Changed

### 1. Auth Service (Port 3001)

**Session Management:**
- ✅ Redis-backed session store (`connect-redis`)
- ✅ Custom session cookie name: `siged.sid`
- ✅ Configurable session domain for subdomain sharing
- ✅ 24-hour session TTL

**New Endpoints:**
- `GET /api/v1/session/validate` - Validate session for other services
- `POST /api/v1/session/refresh` - Extend session TTL
- `GET /api/v1/session/info` - Get session information (debug)

**Configuration (.env):**
```env
# Session domain for subdomain sharing (e.g., .siged.local)
SESSION_DOMAIN=

# Multiple CORS origins
CORS_ORIGINS=http://localhost:3000,http://localhost:3002,http://localhost:3001

# Redis session store
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 2. User Service (Port 3002)

**New Middleware:**
- `SessionAuthMiddleware` - Validates sessions via auth-service
- Automatically attaches user to request if session is valid

**New Decorator:**
- `@SessionUser()` - Extract authenticated user from session

**Usage Example:**
```typescript
@Get('profile')
async getProfile(@SessionUser() user: any) {
  if (!user) {
    throw new UnauthorizedException('Not authenticated');
  }
  return user;
}
```

### 3. Frontend (Port 3000)

**No changes required** - Session cookies are automatically shared!

## Setup Instructions

### Development (localhost)

**Option 1: Individual Ports (Current Setup)**
- Frontend: http://localhost:3000
- Auth: http://localhost:3001
- User: http://localhost:3002
- Redis: localhost:6379

Session sharing works via explicit validation (services call auth-service).

**Option 2: Subdomain Setup (Recommended for Production)**

1. Update `/etc/hosts`:
```bash
127.0.0.1  auth.siged.local
127.0.0.1  users.siged.local
127.0.0.1  app.siged.local
```

2. Update `.env` files:
```env
# Auth Service
SESSION_DOMAIN=.siged.local
CORS_ORIGINS=http://auth.siged.local:3001,http://users.siged.local:3002,http://app.siged.local:3000

# User Service
AUTH_SERVICE_URL=http://auth.siged.local:3001
```

3. Access services:
- Frontend: http://app.siged.local:3000
- Auth: http://auth.siged.local:3001
- Users: http://users.siged.local:3002

### Production Setup

**Using Reverse Proxy (Nginx/Traefik):**

```nginx
# Example Nginx configuration
server {
    listen 443 ssl;
    server_name auth.siged.com;
    
    location / {
        proxy_pass http://auth-service:3001;
        proxy_set_header Cookie $http_cookie;
        proxy_pass_header Set-Cookie;
    }
}

server {
    listen 443 ssl;
    server_name users.siged.com;
    
    location / {
        proxy_pass http://user-service:3002;
        proxy_set_header Cookie $http_cookie;
        proxy_pass_header Set-Cookie;
    }
}
```

**Environment Configuration:**
```env
SESSION_DOMAIN=.siged.com
SESSION_SECRET=<strong-random-secret>
REDIS_HOST=redis.internal
NODE_ENV=production
```

## How It Works

### Authentication Flow

1. **User logs in** at Frontend (http://localhost:3000)
2. **Frontend redirects** to Auth Service (http://localhost:3001/api/v1/auth/login)
3. **Auth Service** authenticates with identity provider (OIDC)
4. **Session created** in Redis with cookie: `siged.sid`
5. **Cookie sent** to frontend (works for all localhost ports)

### Cross-Service Validation

**When User Service needs to validate:**

```typescript
// User Service calls Auth Service
GET http://localhost:3001/api/v1/session/validate
Cookie: siged.sid=<session-id>

// Response:
{
  "valid": true,
  "user": {
    "sub": "user-id",
    "email": "user@example.com",
    "name": "User Name"
  },
  "sessionId": "abc123",
  "expiresAt": "2026-03-10T16:00:00.000Z"
}
```

### Session Sharing (Subdomain Setup)

With `SESSION_DOMAIN=.siged.local`:
- Cookie sent to: `*.siged.local`
- Works for: auth.siged.local, users.siged.local, app.siged.local
- Automatic sharing, no validation calls needed!

## Testing Cross-App SSO

### 1. Start Redis
```bash
docker run -d -p 6379:6379 redis:alpine
# OR if already running via docker-compose
```

### 2. Restart Services
```bash
# Auth Service
cd services/auth-service
npm run start:dev

# User Service
cd services/user-service
npm run start:dev

# Frontend
cd ui/login-auth
npm start
```

### 3. Test Authentication

1. Open http://localhost:3000
2. Login with Identity Provider (OIDC)
3. After login, check session in Redis:
```bash
redis-cli
> KEYS siged:session:*
> GET siged:session:<session-id>
```

### 4. Test Cross-Service Validation

```bash
# Get session cookie from browser DevTools
# Then test validation:
curl -H "Cookie: siged.sid=<your-session-id>" \
  http://localhost:3001/api/v1/session/validate
```

### 5. Test Session Sharing

Open multiple tabs:
- Tab 1: http://localhost:3000 (Frontend)
- Tab 2: http://localhost:3001/api/v1/auth/me (Auth API)
- Tab 3: http://localhost:3002/api/v1/users (User API with SessionAuthMiddleware)

All should recognize the same authenticated user!

## Monitoring & Debugging

### Check Active Sessions
```bash
redis-cli
> KEYS siged:session:*
> TTL siged:session:<session-id>
```

### View Session Data
```bash
curl http://localhost:3001/api/v1/session/info \
  -H "Cookie: siged.sid=<session-id>"
```

### Session Logs
- Auth Service logs session creation/destruction
- User Service logs session validation attempts

## Security Considerations

✅ **Session cookies are:**
- HttpOnly (prevents XSS)
- Secure (HTTPS only in production)
- SameSite=Lax (CSRF protection)
- Domain-restricted

✅ **Redis sessions:**
- Isolated by prefix (`siged:session:`)
- Auto-expire after 24 hours
- Can be revoked centrally

✅ **CORS properly configured:**
- Whitelist specific origins
- Credentials enabled
- No wildcard in production

## Benefits

1. **Single Sign-On** - Login once, access all services
2. **Centralized Sessions** - Manage auth in one place
3. **Scalable** - Redis handles millions of sessions
4. **Secure** - Industry-standard session management
5. **Flexible** - Works with any auth method (OIDC, JWT, etc.)

## Troubleshooting

**Problem: Session not shared across services**
- Check `SESSION_DOMAIN` is set correctly
- Verify all services use same Redis instance
- Check CORS configuration allows credentials

**Problem: Session validation fails**
- Ensure auth-service is running
- Check network connectivity between services
- Verify cookie is being sent in requests

**Problem: Session expires too quickly**
- Adjust `maxAge` in session configuration
- Implement session refresh on user activity

## Next Steps

1. **Implement in User Service** - Add SessionAuthMiddleware to app.module.ts
2. **Add Session Refresh** - Call `/session/refresh` on user activity
3. **Session Monitoring** - Add dashboard to view active sessions
4. **Graceful Logout** - Implement logout across all apps simultaneously
5. **Session Migration** - Handle Redis failover/backup

## Support

For questions or issues with Cross-App SSO:
- Check session logs in auth-service
- Verify Redis connectivity
- Test session validation endpoint directly
