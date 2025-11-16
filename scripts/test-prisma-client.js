#!/usr/bin/env node

/**
 * Script to test Prisma client functionality
 */

const path = require('path');

// Change to dashboard directory
const dashboardDir = path.join(__dirname, '..', 'dashboard');
process.chdir(dashboardDir);

async function testPrismaClient() {
  try {
    console.log('🧪 Testing Prisma client...');
    
    // Import Prisma client
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();

    console.log('✅ Prisma client imported successfully');

    // Check if models exist
    const models = Object.keys(prisma).filter(key => 
      typeof prisma[key] === 'object' && 
      prisma[key] !== null && 
      'findMany' in prisma[key]
    );

    console.log('📋 Available models:', models);

    // Check for required models
    const requiredModels = ['marketplaceData', 'vendorCenterData', 'scrapingSession', 'scrapedProduct'];
    const missingModels = requiredModels.filter(model => !models.includes(model));

    if (missingModels.length > 0) {
      console.error('❌ Missing models:', missingModels);
      console.log('💡 Run: npx prisma generate');
      process.exit(1);
    }

    console.log('✅ All required models are available');

    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connection successful');

    // Test a simple query
    const userCount = await prisma.user.count();
    console.log(`✅ Database query successful (${userCount} users)`);

    await prisma.$disconnect();
    console.log('✅ All tests passed!');

  } catch (error) {
    console.error('❌ Prisma client test failed:', error.message);
    
    if (error.message.includes('Cannot find module')) {
      console.log('💡 Run: npm install && npx prisma generate');
    } else if (error.message.includes('connect')) {
      console.log('💡 Check your DATABASE_URL in .env.local');
    } else {
      console.log('💡 Run: npx prisma generate && npx prisma migrate deploy');
    }
    
    process.exit(1);
  }
}

testPrismaClient();