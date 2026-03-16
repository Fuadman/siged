# Auth Service Development

## Quick Start

```bash
# 1. Clone and setup
git clone <repo-url>
cd auth-service
npm install

# 2. Start services with Docker
docker-compose up -d

# 3. Run migrations
npm run migration:run

# 4. Start development server
npm run start:dev

# 5. Access API docs
open http://localhost:3001/api/docs
```

## Development Workflow

### Code Style
- Format before commit: `npm run format`
- Lint check: `npm run lint`
- All commits must follow Conventional Commits

### Testing
```bash
npm run test              # Run all tests
npm run test:watch      # Watch mode
npm run test:cov        # With coverage
npm run test:e2e        # End-to-end tests
```

### Database
```bash
npm run migration:generate -- --name CreateTableName
npm run migration:run
npm run migration:revert
```

### Docker
```bash
# View logs
docker-compose logs -f auth-service

# Stop services
docker-compose stop

# Remove everything
docker-compose down -v
```

## Debugging

### Debug with Node inspector
```bash
npm run start:debug
# Then open chrome://inspect in Chrome
```

### Check database
```bash
docker-compose exec postgres psql -U auth_user -d auth_db
```

### Check Redis
```bash
docker-compose exec redis redis-cli
```

## API Examples

### Register
```bash
curl -X POST http://localhost:3001/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### Login
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!"
  }'
```

### Protected endpoint
```bash
curl -X GET http://localhost:3001/api/v1/auth/sessions \
  -H "Authorization: Bearer <access_token>"
```

## Environment Variables

Essential variables for development:

```env
NODE_ENV=development
JWT_ACCESS_SECRET=dev-secret-key
JWT_REFRESH_SECRET=dev-refresh-secret-key
DB_HOST=localhost
REDIS_HOST=localhost
```

See `.env.example` for all options.

## Troubleshooting

### Port already in use
```bash
# Find process using port 3001
lsof -i :3001
kill -9 <PID>
```

### Docker won't start
```bash
# Clean up
docker-compose down -v
docker system prune -a

# Start again
docker-compose up -d
```

### Database connection error
```bash
# Check postgres is running
docker-compose ps

# Check logs
docker-compose logs postgres
```

## Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [TypeORM Documentation](https://typeorm.io)
- [JWT Best Practices](https://tools.ietf.org/html/rfc7519)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
