#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔍 Finding files with duplicate logger imports...\n');

// Find all TypeScript/TSX files
const result = execSync(
  'find src -type f \\( -name "*.ts" -o -name "*.tsx" \\) | head -300',
  { encoding: 'utf8' }
);

const files = result.split('\n').filter(f => f.trim());
const duplicates = [];

files.forEach(filePath => {
  if (!filePath) return;
  
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    
    const loggerImports = lines.filter(line => 
      line.includes('import') && 
      line.includes('logger') && 
      line.includes('production-logger')
    );
    
    if (loggerImports.length > 1) {
      duplicates.push({
        file: filePath,
        count: loggerImports.length,
        imports: loggerImports
      });
    }
  } catch (error) {
    // Skip files that can't be read
  }
});

if (duplicates.length > 0) {
  console.log(`Found ${duplicates.length} files with duplicate logger imports:\n`);
  duplicates.forEach(({ file, count, imports }) => {
    console.log(`📁 ${file} (${count} imports)`);
    imports.forEach(imp => console.log(`   ${imp.trim()}`));
    console.log('');
  });
} else {
  console.log('✅ No duplicate logger imports found!');
}