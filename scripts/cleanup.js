#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🧹 Starting project cleanup...\n');

// Directories and files to remove
const itemsToRemove = [
  'dashboard/dashboard-vite',
  'dashboard-vite',
  'demo', // Old demo files - we'll create better examples later
];

// Function to remove directory recursively
function removeDirectory(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.readdirSync(dirPath).forEach((file) => {
      const curPath = path.join(dirPath, file);
      if (fs.lstatSync(curPath).isDirectory()) {
        removeDirectory(curPath);
      } else {
        fs.unlinkSync(curPath);
      }
    });
    fs.rmdirSync(dirPath);
    console.log(`✅ Removed: ${dirPath}`);
  } else {
    console.log(`⚠️  Not found: ${dirPath}`);
  }
}

// Remove specified items
itemsToRemove.forEach(item => {
  const itemPath = path.join(process.cwd(), item);
  if (fs.existsSync(itemPath)) {
    if (fs.lstatSync(itemPath).isDirectory()) {
      removeDirectory(itemPath);
    } else {
      fs.unlinkSync(itemPath);
      console.log(`✅ Removed: ${itemPath}`);
    }
  } else {
    console.log(`⚠️  Not found: ${item}`);
  }
});

console.log('\n🎉 Cleanup completed!');
console.log('\nNext steps:');
console.log('1. Run "npm install" in the root directory');
console.log('2. Run "cd dashboard && npm install" to update dashboard dependencies');
console.log('3. Run "npm test" to ensure everything is working');