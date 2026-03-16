# 🎓 Sistema de Gestión Educativa (MINEDU) - Infraestructura de Microservicios

## Descripción General

Sistema de microservicios para una plataforma educativa completa, con servicios especializados de autenticación y gestión de usuarios.

```
┌─────────────────────────────────────────────────────┐
│                    NGINX (API Gateway)              │
│                    Puerto: 80                        │
└──────────┬─────────────────────────────────┬────────┘
           │                                 │
      ┌────▼────┐                      ┌────▼────┐
      │   Auth   │                      │  Users  │
      │ Service  │                      │ Service │
      │:3001     │                      │ :3002   │
      └────┬────┘                      └────┬────┘
           │                                 │
           └─────────────┬───────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
    ┌────▼────┐     ┌────▼────┐   ┌────▼────┐
    │PostgreSQL│     │  Redis  │   │RabbitMQ │
    │  :5432  │     │ :6379   │   │ :5672   │
    └─────────┘     └─────────┘   └─────────┘
```

## Servicios Incluidos

### 1. **Auth Service** (Puerto 3001)
- Autenticación JWT
- Multi-Factor Authentication (MFA/TOTP)
- Gestión de sesiones
- Rate limiting
- Refresh token rotation

**Endpoints:**
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/register` - Registro
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/logout` - Logout
- `POST /api/v1/auth/mfa/setup` - Configurar MFA
- `POST /api/v1/auth/mfa/verify` - Verificar MFA
- `GET /api/v1/auth/sessions` - Listar sesiones
- `DELETE /api/v1/auth/sessions/:id` - Revocar sesión

### 2. **User Service** (Puerto 3002)
- Gestión de usuarios
- RBAC (Role-Based Access Control)
- ABAC (Attribute-Based Access Control)
- Integración con Auth Service
- Consumo de eventos RabbitMQ

**Endpoints:**
- `GET/POST /users` - Listar/Crear usuarios
- `GET/PATCH/DELETE /users/:id` - CRUD individual
- `GET /users/:id/roles` - Obtener roles
- `POST /users/:id/roles` - Asignar rol
- `GET /roles` - Listar roles
- `POST /roles` - Crear rol
- `GET /permissions` - Listar permisos

### 3. **Infraestructura**
- **PostgreSQL 15** - Base de datos relacional
  - Base `auth_db` para Auth Service
  - Base `user_db` para User Service
- **Redis 7** - Cache y session store
- **RabbitMQ 3.12** - Message broker para eventos
- **Nginx** - API Gateway y proxy inverso

## Instalación Rápida

### Requisitos
- Docker & Docker Compose
- Node.js 18+ (para desarrollo local)
- npm 10+

### Pasos

1. **Clonar y navegar:**
```bash
cd /home/fuad/Documentos/Minedu/prototipos/Siged/services
```

2. **Copiar variables de entorno:**
```bash
cp auth-service/.env.example auth-service/.env
cp user-service/.env.example user-service/.env
```

3. **Levantar infraestructura:**
```bash
docker-compose up -d
```

4. **Instalar dependencias (opcional, para desarrollo local):**
```bash
cd auth-service && npm install
cd ../user-service && npm install
```

5. **Ejecutar migraciones:**
```bash
cd auth-service
npm run migration:run

cd ../user-service
npm run migration:run
```

6. **Verificar servicios:**
```bash
# Auth Service
curl http://localhost:3001/api/v1/health

# User Service
curl http://localhost:3002/api/v1/health

# Documentación Swagger
# Auth: http://localhost:3001/api/docs
# Users: http://localhost:3002/api/docs
```

## Estructura de Carpetas

```
services/
├── auth-service/
│   ├── src/
│   │   ├── modules/auth/
│   │   ├── common/
│   │   ├── config/
│   │   ├── migrations/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── test/
│   ├── docker/
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.js
│   └── Dockerfile
│
├── user-service/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── users/
│   │   │   ├── roles/
│   │   │   ├── permissions/
│   │   │   └── events/
│   │   ├── common/
│   │   ├── config/
│   │   ├── migrations/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── test/
│   ├── docker/
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.config.js
│   └── Dockerfile
│
├── docker/
│   ├── init.sql
│   ├── nginx.conf
│   └── .env.example
│
└── docker-compose.yml
```

## Variables de Entorno

### Auth Service (.env)
```env
NODE_ENV=development
PORT=3001
API_PREFIX=/api/v1

DB_HOST=postgres
DB_PORT=5432
DB_USERNAME=auth_user
DB_PASSWORD=auth_pass
DB_NAME=auth_db

REDIS_HOST=redis
REDIS_PORT=6379

JWT_ACCESS_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-secret-key
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
JWT_ISSUER=edu-platform-auth
```

### User Service (.env)
```env
NODE_ENV=development
PORT=3002
API_PREFIX=/api/v1

DB_HOST=postgres
DB_PORT=5432
DB_USERNAME=user_user
DB_PASSWORD=user_pass
DB_NAME=user_db

RABBITMQ_URL=amqp://rabbitmq:5672
AUTH_SERVICE_URL=http://auth-service:3001
JWT_ACCESS_SECRET=your-secret-key
```

## Desarrollo Local

### Iniciar en modo watch:

```bash
# Terminal 1 - Auth Service
cd auth-service
npm install
npm run start:dev

# Terminal 2 - User Service
cd user-service
npm install
npm run start:dev
```

### Ejecutar tests:

```bash
# Tests unitarios
npm run test

# Tests con cobertura
npm run test:cov

# Tests e2e
npm run test:e2e
```

### Construir para producción:

```bash
# Auth Service
cd auth-service
npm run build

# User Service
cd user-service
npm run build
```

## Flujo de Autenticación

1. **Registro:** `POST /auth/register` → User Service escucha evento `auth.user.registered`
2. **Login:** `POST /auth/login` → Genera JWT tokens
3. **MFA:** `POST /auth/mfa/setup` → Configura TOTP
4. **Refresh:** `POST /auth/refresh` → Genera nuevo token pair
5. **Session:** Almacenada en Redis con información del dispositivo

## Flujo de Autorización (User Service)

1. **Roles:** `POST /users/:id/roles` → Asigna rol a usuario
2. **Permisos:** Rol tiene múltiples permisos (resource:action)
3. **Guards:** `@UseGuards(RolesGuard)` valida acceso
4. **Atributos:** ABAC permite permisos basados en atributos

## Monitoreo

### RabbitMQ Management Console
- URL: http://localhost:15672
- Usuario: guest
- Contraseña: guest

### PostgreSQL
```bash
docker exec -it minedu-postgres psql -U root
\l  # Listar bases
\c auth_db  # Conectar a auth_db
\dt  # Listar tablas
```

### Redis
```bash
docker exec -it minedu-redis redis-cli
KEYS *
GET <key>
```

## Resolución de Problemas

### Problema: Puerto ya en uso
```bash
# Cambiar puerto en docker-compose.yml o:
lsof -i :3001  # Ver qué ocupa el puerto
kill -9 <PID>
```

### Problema: Migraciones no se ejecutan
```bash
# Ejecutar manualmente
cd auth-service
npm run migration:run
```

### Problema: Conexión a base de datos fallida
```bash
# Verificar que PostgreSQL está corriendo
docker ps | grep postgres

# Ver logs
docker logs minedu-postgres
```

## Testing

### Obtener JWT Token

```bash
# 1. Registrar usuario
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!",
    "firstName": "Test",
    "lastName": "User"
  }'

# 2. Login
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123!"
  }'

# Respuesta incluye:
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": { ... }
}

# 3. Usar token en headers
curl http://localhost:3002/api/v1/users \
  -H "Authorization: Bearer <accessToken>"
```

## Próximos Pasos

- [ ] Implementar módulos adicionales (Grades, Classes, Institutions)
- [ ] Integración de Payments
- [ ] Sistema de Notificaciones
- [ ] Analytics y Reporting
- [ ] Admin Dashboard
- [ ] Mobile App (Flutter/React Native)

## Soporte

Para reportar problemas o sugerencias, contactar al equipo de desarrollo.

---

**Versión:** 1.0.0  
**Última actualización:** 6 de marzo de 2026  
**Autor:** MINEDU Development Team
