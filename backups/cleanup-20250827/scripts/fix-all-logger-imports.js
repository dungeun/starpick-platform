#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Find all TypeScript/TSX files
function findAllTypeScriptFiles() {
  try {
    const result = execSync(
      'find src -type f \\( -name "*.ts" -o -name "*.tsx" \\) | grep -v "src/lib/logger/production-logger.ts"',
      { encoding: 'utf8', maxBuffer: 1024 * 1024 * 10 }
    );
    return result.split('\n').filter(f => f.trim());
  } catch (error) {
    console.error('Error finding files:', error);
    return [];
  }
}

// Calculate the correct relative path to the logger
function getCorrectLoggerPath(filePath) {
  // filePath is like: src/app/admin/analytics/page.tsx
  // Logger is at: src/lib/logger/production-logger.ts
  
  const fileDir = path.dirname(filePath);
  const loggerPath = 'src/lib/logger/production-logger';
  
  // Calculate relative path from file directory to logger
  const relativePath = path.relative(fileDir, loggerPath);
  
  // Ensure path starts with './' or '../'
  if (!relativePath.startsWith('.')) {
    return './' + relativePath;
  }
  
  return relativePath;
}

function fixLoggerImport(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      return false;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Check if file has logger import
    const loggerImportPattern = /import\s*{\s*logger\s*}\s*from\s*['"]([^'"]+logger\/production-logger)['"]/;
    const match = content.match(loggerImportPattern);
    
    if (match) {
      const correctPath = getCorrectLoggerPath(filePath);
      const newImport = `import { logger } from '${correctPath}'`;
      
      // Replace the import
      content = content.replace(loggerImportPattern, newImport);
      
      if (content !== originalContent) {
        fs.writeFileSync(fullPath, content);
        console.log(`✅ Fixed: ${filePath}`);
        console.log(`   Old: ${match[1]}`);
        console.log(`   New: ${correctPath}`);
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

console.log('🔧 Fixing all logger import paths...\n');

const files = findAllTypeScriptFiles();
console.log(`Found ${files.length} TypeScript/TSX files to check\n`);

let fixedCount = 0;
let checkedCount = 0;

for (const file of files) {
  checkedCount++;
  if (checkedCount % 100 === 0) {
    console.log(`Progress: ${checkedCount}/${files.length} files checked...`);
  }
  
  if (fixLoggerImport(file)) {
    fixedCount++;
  }
}

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log(`📁 Total checked: ${checkedCount} files`);
console.log('\n✨ Logger import fixing complete!');