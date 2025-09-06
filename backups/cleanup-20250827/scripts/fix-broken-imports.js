#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Files with broken imports based on TypeScript errors
const brokenFiles = [
  'src/app/admin/boards/page.tsx',
  'src/app/admin/language-packs/improved/page.tsx',
  'src/app/admin/language-packs/page.tsx',
  'src/app/admin/reports/[id]/page.tsx',
  'src/app/admin/ui-config-v2/sections/category/page.tsx',
  'src/app/admin/ui-config-v2/sections/hero/page.tsx',
  'src/app/admin/ui-config-v2/sections/ranking/page.tsx',
  'src/app/admin/ui-config-v2/sections/slogan/page.tsx',
  'src/app/api/admin/boards/route.ts',
  'src/app/api/admin/boards/[id]/route.ts',
  'src/app/api/admin/boards/[boardId]/posts/route.ts',
  'src/app/api/admin/boards/[boardId]/posts/[postId]/route.ts',
  'src/app/api/admin/homepage-sections/route.ts',
  'src/app/api/admin/language-packs/route.ts',
  'src/app/api/auth/signup/business/route.ts',
  'src/app/api/auth/verify/route.ts',
  'src/app/api/boards/[boardId]/posts/[postId]/route.ts',
  'src/app/api/cache/invalidate/route.ts',
  'src/app/api/campaigns/[id]/apply/route.ts',
  'src/app/api/categories/[slug]/campaigns/route.ts',
  'src/app/api/home/languages/route.ts',
  'src/app/api/mypage/saved-campaigns/route.ts',
  'src/app/api/mypage/account/route.ts',
  'src/app/auth/signup/business/page.tsx',
  'src/app/boards/[boardId]/posts/[postId]/page.tsx',
  'src/app/boards/[boardId]/posts/new/page.tsx',
  'src/app/campaigns/[id]/page.tsx',
  'src/app/campaigns/page.tsx',
  'src/app/mypage/posts/page.tsx',
  'src/app/mypage/saved-campaigns/page.tsx',
  'src/components/admin/LanguagePackManager.tsx',
  'src/components/admin/ui-config/SectionOrderTabV2.tsx',
  'src/components/auth/business/BusinessSignupForm.tsx',
  'src/components/auth/business/SignupForm.tsx',
  'src/components/boards/BoardHeader.tsx',
  'src/components/boards/PostForm.tsx',
  'src/components/boards/PostList.tsx',
  'src/components/common/LanguageSwitcher.tsx',
  'src/components/home/RankingSection.tsx',
  'src/lib/cache/redis.ts',
  'src/lib/charts/recharts-lite.ts',
  'src/lib/monitoring/performance.ts',
  'src/lib/services/recommendation-service.ts',
  'src/lib/storage/supabase.ts',
  'src/repositories/campaign.repository.ts',
  'src/services/CampaignApplicationService.ts',
  'src/services/NotificationService.ts',
  'src/services/campaign/CampaignService.ts'
];

function fixBrokenImport(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.log(`⚠️  File not found: ${filePath}`);
      return false;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Pattern 1: Fix broken import blocks where logger import was inserted mid-block
    // Example:
    // import {
    // import { logger } from '...';
    //   Something,
    // Becomes:
    // import { logger } from '...';
    // import {
    //   Something,
    const brokenImportPattern = /import\s*{\s*\nimport\s*{\s*logger\s*}\s*from\s*['"][^'"]+['"];?\s*\n/g;
    if (brokenImportPattern.test(content)) {
      content = content.replace(brokenImportPattern, (match) => {
        const loggerImport = match.match(/import\s*{\s*logger\s*}\s*from\s*['"][^'"]+['"];?/)[0];
        return loggerImport + '\nimport {\n';
      });
      console.log(`✅ Fixed broken import block in ${filePath}`);
    }
    
    // Pattern 2: Fix duplicate consecutive logger imports
    const duplicateLoggerPattern = /(import\s*{\s*logger\s*}\s*from\s*['"][^'"]+production-logger['"];?\s*\n)+/g;
    const loggerImports = content.match(duplicateLoggerPattern);
    if (loggerImports && loggerImports.length > 0) {
      // Keep only the first logger import
      let firstLoggerImport = null;
      content = content.replace(duplicateLoggerPattern, (match) => {
        if (!firstLoggerImport) {
          firstLoggerImport = match.trim() + '\n';
          return firstLoggerImport;
        }
        return '';
      });
    }
    
    // Pattern 3: Fix logger import that interrupts another import statement
    // Look for patterns where logger import appears between 'from' and module name
    const interruptedImportPattern = /from\s+import\s*{\s*logger\s*}\s*from\s*['"][^'"]+['"];?\s*['"][^'"]+['"];?/g;
    if (interruptedImportPattern.test(content)) {
      content = content.replace(interruptedImportPattern, (match) => {
        const moduleMatch = match.match(/from\s+import.*?(['""][^'"]+['"];?)$/);
        if (moduleMatch) {
          return `from ${moduleMatch[1]}`;
        }
        return match;
      });
      console.log(`✅ Fixed interrupted import in ${filePath}`);
    }
    
    // Pattern 4: Ensure logger import is at the top of imports if it exists
    const hasLoggerImport = /import\s*{\s*logger\s*}\s*from\s*['"][^'"]*production-logger/.test(content);
    if (hasLoggerImport) {
      // Extract all logger imports
      const loggerImportMatches = content.match(/import\s*{\s*logger\s*}\s*from\s*['"][^'"]*production-logger['"];?/g);
      if (loggerImportMatches && loggerImportMatches.length > 0) {
        // Remove all logger imports
        content = content.replace(/import\s*{\s*logger\s*}\s*from\s*['"][^'"]*production-logger['"];?\s*\n?/g, '');
        
        // Add single logger import after "use client" if present, otherwise at the top
        const useClientMatch = content.match(/^["']use client["'];?\s*\n/);
        const singleLoggerImport = "import { logger } from '../../../lib/logger/production-logger';\n";
        
        if (useClientMatch) {
          content = content.replace(/^(["']use client["'];?\s*\n)/, `$1\n${singleLoggerImport}`);
        } else {
          content = singleLoggerImport + content;
        }
      }
    }
    
    if (content !== originalContent) {
      fs.writeFileSync(fullPath, content);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

console.log('🔧 Fixing broken imports in TypeScript files...\n');

let fixedCount = 0;
let errorCount = 0;

for (const file of brokenFiles) {
  if (fixBrokenImport(file)) {
    fixedCount++;
  } else {
    errorCount++;
  }
}

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log(`⚠️  Skipped or not found: ${errorCount} files`);
console.log('\n✨ Import fixing complete!');