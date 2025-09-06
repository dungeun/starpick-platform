#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Files that need updating from the grep output
const filesToFix = [
  'src/app/api/admin/dashboard/route.ts',
  'src/app/api/admin/dashboard/route.optimized.ts',
  'src/app/admin/page.tsx',
  'src/contexts/OptimizedLanguageContext.tsx',
  'src/components/Header.tsx',
  'src/lib/cache/admin-cache.ts',
  'src/lib/cache/unified-cache.service.ts',
  'src/lib/stores/ui-config.store.ts',
  'src/contexts/LanguageContext.tsx',
  'src/app/terms/page.tsx',
  'src/app/privacy/page.tsx'
];

console.log('🔧 Fixing structured-logger imports to production-logger...\n');

let fixedCount = 0;
let errorCount = 0;

filesToFix.forEach(filePath => {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.error(`❌ File not found: ${filePath}`);
      errorCount++;
      return;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Replace import from structured-logger to production-logger
    content = content.replace(
      /import\s*{\s*logger\s*}\s*from\s*["']([^"']*\/)?structured-logger["']/g,
      (match, pathPrefix) => {
        // Keep the same relative path structure but change to production-logger
        const prefix = pathPrefix || '';
        return `import { logger } from "${prefix}production-logger"`;
      }
    );
    
    if (content !== originalContent) {
      fs.writeFileSync(fullPath, content);
      console.log(`✅ Fixed: ${filePath}`);
      fixedCount++;
    }
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    errorCount++;
  }
});

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log(`❌ Errors: ${errorCount} files`);
console.log('\n✨ Structured logger import fixing complete!');