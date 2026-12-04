#!/usr/bin/env node
/**
 * Environment Validation Script
 * Validates API configuration before starting development server
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Validating Environment Configuration...\n');

// Check if environment files exist
const envFiles = [
  '.env.development.local',
  '.env.local',
  '.env.example'
];

const missingFiles = [];
const envConfig = {};

envFiles.forEach(file => {
  const filePath = path.join(process.cwd(), file);
  if (fs.existsSync(filePath)) {
    console.log(`✅ Found: ${file}`);
    
    // Parse environment file
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    lines.forEach(line => {
      const match = line.match(/^([^#][^=]+)=(.*)$/);
      if (match) {
        const [, key, value] = match;
        envConfig[key.trim()] = value.trim().replace(/^["']|["']$/g, '');
      }
    });
  } else {
    missingFiles.push(file);
    console.log(`❌ Missing: ${file}`);
  }
});

console.log('\n📋 Environment Variables:');
Object.entries(envConfig).forEach(([key, value]) => {
  if (key.startsWith('NEXT_PUBLIC_')) {
    console.log(`   ${key}: ${value}`);
  }
});

// Validate API URL
const apiUrl = envConfig.NEXT_PUBLIC_API_URL;
console.log('\n🔗 API Configuration Validation:');

if (!apiUrl) {
  console.log('❌ NEXT_PUBLIC_API_URL is not set');
  process.exit(1);
}

if (!apiUrl.includes('/api')) {
  console.log('❌ NEXT_PUBLIC_API_URL missing /api suffix');
  console.log(`   Current: ${apiUrl}`);
  console.log(`   Expected: ${apiUrl}/api`);
  process.exit(1);
}

if (apiUrl.includes('/api/api')) {
  console.log('❌ NEXT_PUBLIC_API_URL has double /api prefix');
  console.log(`   Current: ${apiUrl}`);
  console.log(`   Expected: ${apiUrl.replace('/api/api', '/api')}`);
  process.exit(1);
}

console.log(`✅ API URL looks correct: ${apiUrl}`);

// Validate expected endpoints
const expectedEndpoints = [
  '/auth/login',
  '/auth/verify',
  '/users',
  '/dashboard/metrics'
];

console.log('\n🎯 Expected API Endpoints:');
expectedEndpoints.forEach(endpoint => {
  const fullUrl = `${apiUrl}${endpoint}`;
  console.log(`   ${fullUrl}`);
});

console.log('\n✅ Environment validation passed!\n');