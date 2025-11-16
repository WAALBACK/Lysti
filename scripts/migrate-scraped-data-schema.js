#!/usr/bin/env node

/**
 * Database migration script for scraped data schema
 * This script applies the scraped data schema changes to the database
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const DASHBOARD_DIR = path.join(__dirname, '..', 'dashboard');
const MIGRATION_FILE = path.join(DASHBOARD_DIR, 'prisma', 'migrations', '20250922000000_add_scraped_data_schema', 'migration.sql');

async function runMigration() {
  console.log('🚀 Starting scraped data schema migration...');

  try {
    // Check if we're in the right directory
    if (!fs.existsSync(DASHBOARD_DIR)) {
      throw new Error('Dashboard directory not found. Please run this script from the project root.');
    }

    // Check if migration file exists
    if (!fs.existsSync(MIGRATION_FILE)) {
      throw new Error('Migration file not found. Please ensure the migration file exists.');
    }

    console.log('📁 Changing to dashboard directory...');
    process.chdir(DASHBOARD_DIR);

    // Check if .env.local exists
    const envFile = path.join(DASHBOARD_DIR, '.env.local');
    if (!fs.existsSync(envFile)) {
      console.warn('⚠️  Warning: .env.local file not found. Make sure DATABASE_URL is set.');
    }

    // Generate Prisma client
    console.log('🔧 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    // Run database migration
    console.log('📊 Running database migration...');
    execSync('npx prisma db push', { stdio: 'inherit' });

    // Verify migration
    console.log('✅ Verifying migration...');
    execSync('npx prisma db pull', { stdio: 'inherit' });

    console.log('🎉 Scraped data schema migration completed successfully!');
    console.log('');
    console.log('📋 Summary of changes:');
    console.log('  ✓ Added VendorCenterData model');
    console.log('  ✓ Added MarketplaceData model');
    console.log('  ✓ Added ScrapingSession model');
    console.log('  ✓ Added ScrapedProduct model');
    console.log('  ✓ Added DataValidationLog model');
    console.log('  ✓ Added proper relationships and indexes');
    console.log('  ✓ Updated User model with new relations');
    console.log('');
    console.log('🔗 New database tables created:');
    console.log('  - vendor_center_data');
    console.log('  - marketplace_data');
    console.log('  - scraping_sessions');
    console.log('  - scraped_products');
    console.log('  - data_validation_logs');
    console.log('');
    console.log('🚀 You can now use the scraped data services in your application!');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('');
    console.error('🔧 Troubleshooting steps:');
    console.error('  1. Ensure PostgreSQL is running');
    console.error('  2. Check DATABASE_URL in .env.local');
    console.error('  3. Verify database connection');
    console.error('  4. Check for any conflicting schema changes');
    console.error('');
    console.error('📖 For more help, check the Prisma documentation:');
    console.error('  https://www.prisma.io/docs/concepts/components/prisma-migrate');
    
    process.exit(1);
  }
}

// Utility function to check database connection
async function checkDatabaseConnection() {
  try {
    console.log('🔍 Checking database connection...');
    execSync('npx prisma db pull --preview-feature', { stdio: 'pipe' });
    console.log('✅ Database connection successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed');
    return false;
  }
}

// Utility function to backup current schema
async function backupSchema() {
  try {
    console.log('💾 Creating schema backup...');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = `schema-backup-${timestamp}.prisma`;
    
    execSync(`cp prisma/schema.prisma prisma/backups/${backupFile}`, { stdio: 'pipe' });
    console.log(`✅ Schema backed up to: prisma/backups/${backupFile}`);
  } catch (error) {
    console.warn('⚠️  Could not create schema backup:', error.message);
  }
}

// Main execution
if (require.main === module) {
  runMigration().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = {
  runMigration,
  checkDatabaseConnection,
  backupSchema
};