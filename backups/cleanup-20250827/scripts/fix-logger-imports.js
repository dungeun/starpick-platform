#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Files that need updating from the grep output
const filesToFix = [
  'src/services/campaign.service.ts',
  'src/components/OptimizedMyPage.tsx',
  'src/components/HomePage.tsx',
  'src/components/OptimizedCampaignList.tsx',
  'src/lib/services/ui-section.service.ts',
  'src/components/OptimizedHomePage.tsx',
  'src/lib/admin-json-sync.ts',
  'src/app/campaigns/page.tsx',
  'src/lib/cache/json-cache-strategy.ts',
  'src/lib/cache/header-manager.ts',
  'src/app/api/ui-sections/route.ts',
  'src/app/admin/page.original.tsx',
  'src/lib/cache/enhanced-cache.ts',
  'src/app/campaigns/page-v2.tsx',
  'src/lib/api/response-handler.ts',
  'src/lib/cache/preload-service.ts',
  'src/lib/cache/json-backup-manager.ts',
  'src/lib/cache/json-loader.ts',
  'src/lib/cache/redis-cache-layer.ts',
  'src/lib/cache/homepage-manager.ts',
  'src/app/api/admin/header/route.ts',
  'src/app/api/cache/update-json/route.ts',
  'src/app/api/cache/refresh/route.ts',
  'src/app/api/admin/translations/route.ts',
  'src/app/api/admin/translations/batch/route.ts',
  'src/app/api/admin/sections/invalidate/route.ts',
  'src/app/api/home/sections/route.ts',
  'src/app/api/admin/homepage-sections/route.ts',
  'src/app/api/admin/ui-sections/route.ts'
];

console.log('🔧 Fixing logger imports from @/lib/logger to @/lib/logger/production-logger...\n');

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
    
    // Replace the import statement - handle both logger and log imports
    content = content.replace(
      /import\s*{\s*(logger|log)\s*}\s*from\s*["']@\/lib\/logger["']/g,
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
console.log('\n✨ Logger import fixing complete!');