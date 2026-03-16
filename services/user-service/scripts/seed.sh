#!/bin/bash

# User Service Seeding Script
set -e

echo "🌱 Seeding test users..."
npm run seed:test-users

echo ""
echo "✅ Seeding completed!"
