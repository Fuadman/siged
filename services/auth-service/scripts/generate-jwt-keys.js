#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Generate RSA key pairs for JWT signing
function generateKeyPair() {
  const { generateKeyPairSync } = require('crypto');
  
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 4096,
    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },
  });

  return { privateKey, publicKey };
}

function generateJWTSecrets() {
  const access = generateKeyPair();
  const refresh = generateKeyPair();

  const content = `# JWT Keys - Auto generated
# DO NOT commit this file to version control

# Access Token Keys
JWT_ACCESS_SECRET="${access.privateKey.replace(/\n/g, '\\n')}"
JWT_PUBLIC_KEY="${access.publicKey.replace(/\n/g, '\\n')}"

# Refresh Token Keys
JWT_REFRESH_SECRET="${refresh.privateKey.replace(/\n/g, '\\n')}"
JWT_REFRESH_PUBLIC_KEY="${refresh.publicKey.replace(/\n/g, '\\n')}"
`;

  const envPath = path.join(__dirname, '../.env.local');
  fs.writeFileSync(envPath, content);

  console.log('✅ JWT keys generated successfully');
  console.log(`📝 Keys saved to: ${envPath}`);
  console.log('⚠️  Add .env.local to .gitignore (already done)');
}

generateJWTSecrets();
