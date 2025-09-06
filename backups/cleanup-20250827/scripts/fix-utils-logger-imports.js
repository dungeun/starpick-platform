#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Files that need updating from the grep output
const filesToFix = [
  'src/app/api/auth/login/route.ts',
  'src/app/api/auth/register/route.ts',
  'src/app/api/campaigns/route.improved.ts',
  'src/lib/cache/redis-manager.ts',
  'src/lib/monitoring/custom-metrics.ts',
  'src/repositories/campaign.repository.ts',
  'src/lib/monitoring/sentry.ts',
  'src/lib/monitoring/datadog.ts',
  'src/lib/error-handler-new.ts',
  'src/lib/auth/services.ts',
  'src/lib/admin-auth.ts',
  'src/hooks/useCachedData.ts'
];

console.log('🔧 Fixing utils/logger imports to logger/production-logger...\n');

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
    
    // Replace import from utils/logger to logger/production-logger
    content = content.replace(
      /import\s*{\s*logger\s*}\s*from\s*["']@\/lib\/utils\/logger["']/g,
      'import { logger } from "@/lib/logger/production-logger"'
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
console.log('\n✨ Utils logger import fixing complete!');