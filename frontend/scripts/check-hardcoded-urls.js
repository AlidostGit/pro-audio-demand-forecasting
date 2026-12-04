#!/usr/bin/env node

/**
 * Pre-commit hook to detect hard-coded API URLs in source code
 * Prevents deployment issues by catching localhost URLs before commit
 */

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// Patterns to detect hard-coded URLs
const FORBIDDEN_PATTERNS = [
  /localhost:\d+/g,
  /127\.0\.0\.1:\d+/g,
  /0\.0\.0\.0:\d+/g,
  /http:\/\/[^/]*:\d+/g,
  /process\.env\.NEXT_PUBLIC_API_URL.*\|\|.*http/g,
  /const\s+\w*[Uu][Rr][Ll]\s*=\s*['"](https?:\/\/|http)/g,
  /fetch\s*\(\s*['"](https?:\/\/|http)/g,
];

// Allowed patterns (exceptions)
const ALLOWED_PATTERNS = [
  /import.*apiBase/g,
  /from.*apiBase/g,
  /apiFetch\s*\(/g,
  /API_BASE/g,
  /\.env\.local\.example/g,
  /\/\*\*[\s\S]*?\*\//g, // Comments
  /\/\/.*$/gm, // Single line comments
];

// File patterns to check
const SOURCE_PATTERNS = [
  'src/**/*.{ts,tsx,js,jsx}',
  'app/**/*.{ts,tsx,js,jsx}',
  '!src/**/*.test.{ts,tsx,js,jsx}',
  '!src/**/*.spec.{ts,tsx,js,jsx}',
  '!**/*.d.ts',
  '!node_modules/**',
  '!.next/**',
  '!dist/**',
  '!build/**'
];

/**
 * Check if content contains allowed patterns that make URL usage acceptable
 */
function hasAllowedPattern(content) {
  return ALLOWED_PATTERNS.some(pattern => pattern.test(content));
}

/**
 * Remove comments and strings from content for more accurate detection
 */
function sanitizeContent(content) {
  // Remove multi-line comments
  content = content.replace(/\/\*[\s\S]*?\*\//g, '');
  // Remove single-line comments
  content = content.replace(/\/\/.*$/gm, '');
  // Remove strings (but keep the structure to maintain line numbers)
  content = content.replace(/'[^']*'/g, "''");
  content = content.replace(/"[^"]*"/g, '""');
  content = content.replace(/`[^`]*`/g, '``');
  return content;
}

/**
 * Check a single file for hard-coded URLs
 */
function checkFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    const sanitizedContent = sanitizeContent(content);
    
    const violations = [];
    const lines = originalContent.split('\n');
    
    for (const pattern of FORBIDDEN_PATTERNS) {
      let match;
      pattern.lastIndex = 0; // Reset regex state
      
      while ((match = pattern.exec(sanitizedContent)) !== null) {
        const beforeMatch = sanitizedContent.substring(0, match.index);
        const lineNumber = beforeMatch.split('\n').length;
        const lineContent = lines[lineNumber - 1];
        
        // Skip if this line has allowed patterns
        if (hasAllowedPattern(lineContent)) {
          continue;
        }
        
        violations.push({
          pattern: pattern.source,
          match: match[0],
          line: lineNumber,
          content: lineContent.trim()
        });
      }
    }
    
    return violations;
  } catch (error) {
    console.error(`Error checking file ${filePath}:`, error.message);
    return [];
  }
}

/**
 * Main execution
 */
async function main() {
  console.log('🔍 Checking for hard-coded API URLs...');
  
  let totalViolations = 0;
  let filesWithViolations = 0;
  
  for (const pattern of SOURCE_PATTERNS) {
    const files = glob.sync(pattern, { cwd: process.cwd() });
    
    for (const file of files) {
      const violations = checkFile(file);
      
      if (violations.length > 0) {
        if (filesWithViolations === 0) {
          console.log('\n❌ Hard-coded URLs detected:\n');
        }
        
        filesWithViolations++;
        console.log(`📁 ${file}:`);
        
        for (const violation of violations) {
          console.log(`   Line ${violation.line}: ${violation.match}`);
          console.log(`   Code: ${violation.content}`);
          console.log('');
          totalViolations++;
        }
      }
    }
  }
  
  if (totalViolations > 0) {
    console.log('💡 To fix these issues:');
    console.log('   1. Replace hard-coded URLs with imports from @/lib/apiBase');
    console.log('   2. Use apiFetch() or API_BASE instead of fetch() with URLs');
    console.log('   3. Ensure environment variables are used properly');
    console.log('');
    console.log('✅ Example of correct usage:');
    console.log('   import { apiFetch } from "@/lib/apiBase";');
    console.log('   const response = await apiFetch("/api/endpoint");');
    console.log('');
    
    process.exit(1);
  }
  
  console.log('✅ No hard-coded URLs found. Code is ready for deployment!');
}

// Run only if this script is executed directly
if (require.main === module) {
  main().catch(error => {
    console.error('Error:', error);
    process.exit(1);
  });
}

module.exports = { checkFile, FORBIDDEN_PATTERNS, ALLOWED_PATTERNS };