# Auth Service Auth Service - Microservicio de Autenticación

Sistema de autenticación con soporte para JWT, MFA (TOTP) y gestión de sesiones, construido con NestJS, PostgreSQL y Redis.

## 📋 Características

### ✅ Autenticación JWT
- Login y registro de usuarios
- Access tokens de corta duración (15 minutos)
- Refresh tokens rotativos (7 días)
- Cierre de sesión seguro

### 🔐 Multi-Factor Authentication (MFA)
- Configuración de TOTP (Time-based One-Time Password)
- Códigos de respaldo para recuperación
- Generación de códigos QR para escaneo
- Verificación de MFA en login

### 📱 Gestión de Sesiones
- Almacenamiento de sesiones en PostgreSQL
- Información de dispositivo e IP
- Revocación de sesiones específicas
- Revocación de todas las sesiones

### 🛡️ Seguridad
- Rate limiting en login (5 intentos por minuto)
- Bloqueo temporal después de 5 fallos
- Hash bcrypt para passwords (cost factor 12)
- Tokens JWT firmados
- Validación con class-validator

## 🚀 Inicio Rápido

### Requisitos Previos
- Node.js 20+
- Docker y Docker Compose
- npm o yarn

### Instalación Local

```bash
# Clonar repositorio y navegar al directorio
cd auth-service

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Instalar y ejecutar servicios con Docker Compose
docker-compose up -d

# Ejecutar migraciones
npm run migration:run

# Iniciar en modo desarrollo
npm run start:dev
```

### Usando Docker Compose

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f auth-service

# Detener servicios
docker-compose down
```

## 📚 API Endpoints

### Autenticación
- `POST /api/v1/auth/register` - Registrar nuevo usuario
- `POST /api/v1/auth/login` - Login de usuario
- `POST /api/v1/auth/logout` - Logout (requiere autenticación)
- `POST /api/v1/auth/refresh` - Renovar access token

### MFA
- `POST /api/v1/auth/mfa/setup` - Configurar MFA
- `POST /api/v1/auth/mfa/verify` - Verificar y habilitar MFA
- `POST /api/v1/auth/mfa/disable` - Deshabilitar MFA

### Sesiones
- `GET /api/v1/auth/sessions` - Listar sesiones activas
- `DELETE /api/v1/auth/sessions/:id` - Revocar sesión específica
- `DELETE /api/v1/auth/sessions` - Revocar todas las sesiones

### Health
- `GET /api/v1/health` - Health check (sin autenticación)

## 🧪 Testing

```bash
# Ejecutar tests unitarios
npm run test

# Ejecutar tests con cobertura
npm run test:cov

# Ejecutar tests e2e
npm run test:e2e

# Ejecutar tests en watch mode
npm run test:watch
```

## 📖 Documentación API

La documentación Swagger está disponible en:
```
http://localhost:3001/api/docs
```

## 🏗️ Estructura del Proyecto

```
auth-service/
├── src/
│   ├── modules/
│   │   ├── auth/              # Módulo de autenticación
│   │   │   ├── dto/           # Data Transfer Objects
│   │   │   ├── entities/      # Entidades TypeORM
│   │   │   ├── guards/        # Guards de autenticación
│   │   │   ├── strategies/    # Estrategias Passport
│   │   │   ├── interfaces/    # Interfaces TypeScript
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   └── auth.module.ts
│   │   ├── users/             # Interfaz de usuario (referencia)
│   │   └── health/            # Health check
│   ├── common/
│   │   ├── decorators/        # Decoradores personalizados
│   │   ├── filters/           # Exception filters
│   │   ├── interceptors/      # HTTP interceptors
│   │   └── utils/             # Utilidades (encriptación, etc)
│   ├── config/                # Configuración (DB, Redis, JWT)
│   ├── app.module.ts          # Módulo raíz
│   └── main.ts                # Punto de entrada
├── test/                      # Tests e2e
├── docker/                    # Dockerfiles
├── docker-compose.yml         # Composición de servicios
├── package.json
├── tsconfig.json
└── README.md
```

## 🔧 Variables de Entorno

```env
# App
NODE_ENV=development
PORT=3001
API_PREFIX=/api/v1

# Database
DB_HOST=postgres
DB_PORT=5432
DB_USERNAME=auth_user
DB_PASSWORD=auth_pass
DB_NAME=auth_db

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_ACCESS_SECRET=your-secret-key
JWT_ACCESS_EXPIRATION=15m
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_REFRESH_EXPIRATION=7d
JWT_ISSUER=edu-platform-auth

# MFA
MFA_ISSUER=EducationalPlatform
MFA_DIGITS=6
MFA_STEP=30

# Security
BCRYPT_ROUNDS=12
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_DURATION_MINUTES=30
MAX_CONCURRENT_SESSIONS=5

# RabbitMQ
RABBITMQ_URL=amqp://rabbitmq:5672
RABBITMQ_EXCHANGE=edu.events
```

## 📦 Scripts NPM

```bash
npm run build          # Compilar TypeScript a JavaScript
npm run start          # Iniciar en producción
npm run start:dev      # Iniciar en modo desarrollo con watch
npm run start:debug    # Iniciar con debugger
npm run start:prod     # Iniciar desde build
npm run test           # Ejecutar tests
npm run test:watch     # Tests en watch mode
npm run test:cov       # Tests con coverage
npm run test:e2e       # Tests e2e
npm run lint           # Ejecutar ESLint y fix
npm run format         # Formatear código con Prettier
```

## 🗄️ Base de Datos

Las entidades implementadas son:

### refresh_tokens
- Almacena tokens de refresco
- Incluye información de dispositivo e IP
- Soporta revocación y rotación de tokens

### mfa_secrets
- Almacena secretos TOTP por usuario
- Códigos de respaldo hasheados
- Estado de verificación

### login_attempts
- Registro de intentos de login
- Para rate limiting y auditoría
- Información de éxito/fallo y razón

## 🔐 Seguridad

- **Password Hashing**: bcrypt con 12 rounds
- **JWT Signing**: HS256
- **Refresh Token Rotation**: Nuevos tokens en cada refresh
- **Rate Limiting**: Redis para control de intentos
- **CORS**: Configurable por entorno
- **Helmet**: Headers de seguridad HTTP
- **Validación**: class-validator con tipos estrictos

## 🚨 Logging

Winston está configurado para:
- Logs estructurados en JSON
- Niveles de log: error, warn, info, debug
- Información de contexto (usuario, acción, tiempo)

## 🤝 Integración con Otros Servicios

Este servicio está diseñado para comunicarse con:
- **User Service**: Para crear y validar usuarios
- **Event Bus (RabbitMQ)**: Para emitir eventos de autenticación

### Eventos Emitidos
- `auth.user.registered` - Nuevo usuario registrado
- `auth.user.logged_in` - Usuario inició sesión
- `auth.user.logged_out` - Usuario cerró sesión
- `auth.mfa.enabled` - MFA habilitado
- `auth.session.revoked` - Sesión revocada

## 📝 Convenciones de Código

- **Commits**: Conventional Commits
- **Linting**: ESLint con TypeScript
- **Formatting**: Prettier
- **Pre-commit**: Husky (opcional)

## 🐛 Troubleshooting

### El servicio no puede conectarse a PostgreSQL
```bash
# Verificar que el contenedor está ejecutándose
docker-compose ps

# Ver logs
docker-compose logs postgres

# Reiniciar servicios
docker-compose restart postgres
```

### Rate limiting activado
- El servicio limita a 5 intentos de login por IP/email en 1 minuto
- Esperar 1 minuto o cambiar IP para reintentar

### Tests fallando
```bash
# Asegurar que .env.test está configurado
# Ejecutar solo tests específicos
npm run test -- src/modules/auth/auth.service.spec.ts
```

## 📄 Licencia

UNLICENSED

## 👥 Autores

MINEDU

## 📞 Soporte

Para reportar issues o contribuir, contactar al equipo de desarrollo.
