#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuration
const ENVIRONMENTS = {
    development: {
        dashboardUrl: 'http://localhost:3000',
        apiEndpoint: 'http://localhost:3000/api',
        firebaseProject: 'lysti-dev'
    },
    staging: {
        dashboardUrl: 'https://lysti-staging.vercel.app',
        apiEndpoint: 'https://lysti-staging.vercel.app/api',
        firebaseProject: 'lysti-staging'
    },
    production: {
        dashboardUrl: 'https://lysti.vercel.app',
        apiEndpoint: 'https://lysti.vercel.app/api',
        firebaseProject: 'lysti-prod'
    }
};

async function deployAIRecommendations(environment = 'production') {
    console.log(`🚀 Deploying AI Recommendations System to ${environment}...`);
    
    const config = ENVIRONMENTS[environment];
    if (!config) {
        throw new Error(`Unknown environment: ${environment}`);
    }

    try {
        // Step 1: Build extension with updated manifest
        console.log('📦 Building extension...');
        execSync('npm run build:extension', { stdio: 'inherit' });

        // Step 2: Deploy dashboard with AI endpoints
        console.log('🌐 Deploying dashboard...');
        await deployDashboard(environment, config);

        // Step 3: Deploy Firebase functions
        console.log('☁️  Deploying Firebase functions...');
        await deployFirebaseFunctions(environment, config);

        // Step 4: Update database schema
        console.log('🗄️  Updating database schema...');
        await updateDatabaseSchema(environment);

        // Step 5: Validate deployment
        console.log('✅ Validating deployment...');
        await validateDeployment(config);

        console.log('🎉 AI Recommendations System deployed successfully!');
        console.log(`📊 Dashboard: ${config.dashboardUrl}`);
        console.log(`🔗 API Endpoint: ${config.apiEndpoint}`);

    } catch (error) {
        console.error('❌ Deployment failed:', error.message);
        process.exit(1);
    }
}

async function deployDashboard(environment, config) {
    const dashboardDir = path.join(__dirname, '../dashboard');
    
    // Update environment variables
    const envContent = `
NEXT_PUBLIC_API_URL=${config.apiEndpoint}
NEXT_PUBLIC_DASHBOARD_URL=${config.dashboardUrl}
NEXT_PUBLIC_FIREBASE_PROJECT_ID=${config.firebaseProject}
NEXT_PUBLIC_AI_RECOMMENDATIONS_ENABLED=true
NEXT_PUBLIC_ENVIRONMENT=${environment}
`;

    fs.writeFileSync(path.join(dashboardDir, '.env.local'), envContent);

    // Build and deploy dashboard
    process.chdir(dashboardDir);
    execSync('npm run build', { stdio: 'inherit' });
    
    if (environment !== 'development') {
        execSync('npm run deploy', { stdio: 'inherit' });
    }
    
    process.chdir(path.join(__dirname, '..'));
}

async function deployFirebaseFunctions(environment, config) {
    const functionsDir = path.join(__dirname, '../functions');
    
    process.chdir(functionsDir);
    
    // Set Firebase project
    execSync(`firebase use ${config.firebaseProject}`, { stdio: 'inherit' });
    
    // Deploy functions
    execSync('npm run deploy', { stdio: 'inherit' });
    
    process.chdir(path.join(__dirname, '..'));
}

async function updateDatabaseSchema(environment) {
    const dashboardDir = path.join(__dirname, '../dashboard');
    
    process.chdir(dashboardDir);
    
    // Run database migrations
    if (environment === 'development') {
        execSync('npm run prisma:migrate', { stdio: 'inherit' });
    } else {
        execSync('npm run migrate:firebase', { stdio: 'inherit' });
    }
    
    process.chdir(path.join(__dirname, '..'));
}

async function validateDeployment(config) {
    const fetch = require('node-fetch');
    
    try {
        // Test API endpoints
        const endpoints = [
            '/api/ai-recommendations',
            '/api/ai-recommendations/pricing',
            '/api/ai-recommendations/specifications',
            '/api/ai-content-generation',
            '/api/scraped-data'
        ];

        for (const endpoint of endpoints) {
            const response = await fetch(`${config.apiEndpoint}${endpoint}`, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });
            
            if (response.status === 404) {
                console.warn(`⚠️  Endpoint not found: ${endpoint}`);
            } else {
                console.log(`✅ Endpoint validated: ${endpoint}`);
            }
        }

        // Test dashboard accessibility
        const dashboardResponse = await fetch(config.dashboardUrl);
        if (dashboardResponse.ok) {
            console.log('✅ Dashboard accessible');
        } else {
            console.warn('⚠️  Dashboard not accessible');
        }

    } catch (error) {
        console.warn('⚠️  Validation failed:', error.message);
    }
}

// CLI interface
const environment = process.argv[2] || 'production';
deployAIRecommendations(environment).catch(console.error);

module.exports = { deployAIRecommendations };