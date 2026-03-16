import axios from 'axios';

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3002/api/v1';

interface TestUser {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  status?: 'active' | 'inactive' | 'suspended' | 'pending';
}

const TEST_USERS: TestUser[] = [
  {
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    phone: '+591701234567',
    status: 'active',
  },
  {
    email: 'admin@example.com',
    firstName: 'Admin',
    lastName: 'User',
    phone: '+591702234567',
    status: 'active',
  },
  {
    email: 'student@example.com',
    firstName: 'Student',
    lastName: 'Demo',
    phone: '+591703234567',
    status: 'active',
  },
  {
    email: 'teacher@example.com',
    firstName: 'Teacher',
    lastName: 'Demo',
    phone: '+591704234567',
    status: 'active',
  },
  {
    email: 'inactive@example.com',
    firstName: 'Inactive',
    lastName: 'User',
    status: 'inactive',
  },
];

async function createTestUsers(): Promise<void> {
  console.log('🌱 Creating test users...\n');

  for (const user of TEST_USERS) {
    try {
      const response = await axios.post(`${USER_SERVICE_URL}/users`, user);
      console.log(`✅ Created user: ${user.email}`);
      console.log(`   ID: ${response.data.id}`);
      console.log(`   Full Name: ${response.data.fullName}\n`);
    } catch (error: any) {
      if (error.response?.status === 409) {
        console.log(`⚠️  User already exists: ${user.email}\n`);
      } else {
        console.error(`❌ Failed to create user ${user.email}:`, error.message);
      }
    }
  }

  console.log('\n📋 Test Users Summary:');
  console.log('─────────────────────────────────────────');
  console.log('Email                 | Password');
  console.log('─────────────────────────────────────────');
  TEST_USERS.forEach((user) => {
    console.log(`${user.email.padEnd(21)} | (any password for JWT login)`);
  });
  console.log('─────────────────────────────────────────');
  console.log('\n💡 Usage:');
  console.log('1. Open http://localhost:3000/login');
  console.log('2. Select "Login with Email & Password"');
  console.log('3. Use any email above with any password');
  console.log('\n✅ Setup completed!\n');
}

createTestUsers().catch((error) => {
  console.error('Fatal error:', error.message);
  process.exit(1);
});
