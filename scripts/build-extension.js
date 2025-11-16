#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

// Configuration
const EXTENSION_DIR = 'src/extension';
const BUILD_DIR = 'dist';
const EXTENSION_NAME = 'lysti-ai-extension';

async function buildExtension() {
    console.log('🚀 Building Lysti AI Extension with Dynamic AI Recommendations...');

    // Create build directory if it doesn't exist
    if (!fs.existsSync(BUILD_DIR)) {
        fs.mkdirSync(BUILD_DIR, { recursive: true });
    }

    // Copy extension files to build directory
    const buildExtensionDir = path.join(BUILD_DIR, 'extension');
    
    // Remove existing build
    if (fs.existsSync(buildExtensionDir)) {
        fs.rmSync(buildExtensionDir, { recursive: true, force: true });
    }

    // Copy extension directory
    copyDirectory(EXTENSION_DIR, buildExtensionDir);
    
    // Copy manifest.json to build directory
    fs.copyFileSync('manifest.json', path.join(buildExtensionDir, 'manifest.json'));

    console.log('✅ Extension files copied to build directory');

    // Validate AI recommendation components
    await validateAIComponents(buildExtensionDir);

    // Create ZIP package for Chrome Web Store
    await createZipPackage(buildExtensionDir);

    console.log('🎉 Extension build completed successfully!');
    console.log(`📦 Package created: ${BUILD_DIR}/${EXTENSION_NAME}.zip`);
    console.log(`📁 Unpacked extension: ${buildExtensionDir}`);
}

async function validateAIComponents(buildDir) {
    console.log('🔍 Validating AI recommendation components...');
    
    const requiredFiles = [
        'services/formFieldDetector.js',
        'services/aiRecommendationDropdown.js',
        'services/dropdownManager.js',
        'services/intelligentAPIClient.js',
        'services/databaseIntegrationManager.js',
        'services/pricingIntegration.js',
        'services/skuGenerator.js',
        'services/specificationDropdown.js',
        'services/intelligentContentDropdowns.js',
        'services/comprehensiveErrorHandler.js',
        'services/secureDataHandler.js',
        'services/privacyManager.js',
        'content/vendorcenter-ai-integration.js',
        'content/ai-dropdown-system.js'
    ];

    const missingFiles = [];
    
    for (const file of requiredFiles) {
        const filePath = path.join(buildDir, file);
        if (!fs.existsSync(filePath)) {
            missingFiles.push(file);
        }
    }

    if (missingFiles.length > 0) {
        console.warn('⚠️  Missing AI recommendation files:');
        missingFiles.forEach(file => console.warn(`   - ${file}`));
    } else {
        console.log('✅ All AI recommendation components validated');
    }
}

function copyDirectory(src, dest) {
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true });
    }

    const entries = fs.readdirSync(src, { withFileTypes: true });

    for (const entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (entry.isDirectory()) {
            copyDirectory(srcPath, destPath);
        } else {
            fs.copyFileSync(srcPath, destPath);
        }
    }
}

function createZipPackage(sourceDir) {
    return new Promise((resolve, reject) => {
        const output = fs.createWriteStream(path.join(BUILD_DIR, `${EXTENSION_NAME}.zip`));
        const archive = archiver('zip', { zlib: { level: 9 } });

        output.on('close', () => {
            console.log(`📦 ZIP package created: ${archive.pointer()} total bytes`);
            resolve();
        });

        archive.on('error', (err) => {
            reject(err);
        });

        archive.pipe(output);
        archive.directory(sourceDir, false);
        archive.finalize();
    });
}

// Run the build
buildExtension().catch(console.error);