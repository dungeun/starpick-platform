#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Find all files with potential broken imports
function findFilesWithBrokenImports() {
  try {
    const result = execSync(
      'find src -type f \\( -name "*.ts" -o -name "*.tsx" \\) -exec grep -l "^import {$" {} \\;',
      { encoding: 'utf8', maxBuffer: 1024 * 1024 * 10 }
    );
    return result.split('\n').filter(f => f.trim());
  } catch (error) {
    console.log('⚠️  No more files with broken imports pattern found');
    return [];
  }
}

function fixImportBlock(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      return false;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const lines = content.split('\n');
    let fixed = false;
    
    // Find and fix broken import blocks
    for (let i = 0; i < lines.length - 1; i++) {
      // Pattern: import statement ending with just "{"
      if (lines[i].trim() === 'import {') {
        // Check if next line is a logger import
        if (lines[i + 1].includes('import { logger }')) {
          // Move logger import before the broken import
          const loggerImport = lines[i + 1];
          lines.splice(i + 1, 1); // Remove logger import from its position
          lines[i] = loggerImport; // Replace broken import with logger import
          lines.splice(i + 1, 0, 'import {'); // Add back the import {
          fixed = true;
        }
      }
    }
    
    if (fixed) {
      fs.writeFileSync(fullPath, lines.join('\n'));
      console.log(`✅ Fixed ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

console.log('🔧 Finding and fixing all broken imports...\n');

const files = findFilesWithBrokenImports();
console.log(`Found ${files.length} files with potential issues\n`);

let fixedCount = 0;

for (const file of files) {
  if (fixImportBlock(file)) {
    fixedCount++;
  }
}

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log('\n✨ Import fixing complete!');