#!/bin/bash

# Auth Service Setup Script
set -e

echo "🔧 Setting up Auth Service..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    exit 1
fi

echo "✅ Node.js version: $(node --version)"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate JWT keys
echo "🔐 Generating JWT keys..."
npm run generate:keys

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "⚠️  Please update .env with your configuration"
fi

# Start Docker services
echo "🐳 Starting Docker services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 10

# Run migrations
echo "🔄 Running database migrations..."
npm run migration:run

echo "✅ Setup completed successfully!"
echo ""
echo "🚀 To start the service in development mode:"
echo "   npm run start:dev"
echo ""
echo "📖 API Documentation available at:"
echo "   http://localhost:3001/api/docs"
