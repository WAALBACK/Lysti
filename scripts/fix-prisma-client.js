#!/usr/bin/env node

/**
 * Script to fix Prisma client issues
 * This script regenerates the Prisma client and runs necessary migrations
 */

const { execSync } = require('child_process');
const path = require('path');

console.log('🔧 Fixing Prisma client issues...');

// Change to dashboard directory
const dashboardDir = path.join(__dirname, '..', 'dashboard');
process.chdir(dashboardDir);

try {
  console.log('📦 Installing dependencies...');
  execSync('npm install', { stdio: 'inherit' });

  console.log('🗄️  Generating Prisma client...');
  execSync('npx prisma generate', { stdio: 'inherit' });

  console.log('🔄 Running database migrations...');
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });

  console.log('✅ Prisma client fixed successfully!');
  console.log('');
  console.log('You can now:');
  console.log('1. Run the development server: npm run dev');
  console.log('2. View the database: npm run prisma:studio');
  console.log('3. Run tests: npm test');

} catch (error) {
  console.error('❌ Error fixing Prisma client:', error.message);
  console.log('');
  console.log('Manual steps to fix:');
  console.log('1. cd dashboard');
  console.log('2. npm install');
  console.log('3. npx prisma generate');
  console.log('4. npx prisma migrate deploy');
  process.exit(1);
}