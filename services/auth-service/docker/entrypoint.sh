#!/bin/sh
set -e

echo "Starting Auth Service..."

# Wait for database to be ready
if [ -n "$DB_HOST" ]; then
  echo "Waiting for database at $DB_HOST:$DB_PORT..."
  until nc -z "$DB_HOST" "$DB_PORT"; do
    echo "Database is unavailable - sleeping"
    sleep 1
  done
  echo "Database is up"
fi

# Wait for Redis to be ready
if [ -n "$REDIS_HOST" ]; then
  echo "Waiting for Redis at $REDIS_HOST:$REDIS_PORT..."
  until nc -z "$REDIS_HOST" "$REDIS_PORT"; do
    echo "Redis is unavailable - sleeping"
    sleep 1
  done
  echo "Redis is up"
fi

# Run migrations
if [ "$NODE_ENV" != "production" ]; then
  echo "Running database migrations..."
  npm run migration:run || true
fi

echo "Starting application..."
exec "$@"
