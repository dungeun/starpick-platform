#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Find files with logger errors
function findFilesWithLoggerErrors() {
  const errorFiles = [
    'src/app/(auth)/login/page.tsx',
    'src/app/(auth)/register/page.tsx',
    'src/app/admin/activities/page.tsx',
    'src/app/admin/analytics/OptimizedPage.tsx'
  ];
  
  // Also find more files with similar patterns
  try {
    const result = execSync(
      'grep -r "logger\\.(error\\|info\\|warn\\|debug)(" src --include="*.tsx" --include="*.ts" -l | head -50',
      { encoding: 'utf8', maxBuffer: 1024 * 1024 * 10 }
    );
    const foundFiles = result.split('\n').filter(f => f.trim());
    return [...new Set([...errorFiles, ...foundFiles])];
  } catch (error) {
    return errorFiles;
  }
}

function fixLoggerUsage(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      return false;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Fix logger.error with proper parameters
    // Pattern 1: logger.error("message", error)
    // Should be: logger.error("message", error as Error)
    content = content.replace(
      /logger\.error\(([^,]+),\s*(\w+)\)/g,
      (match, msg, errorVar) => {
        // Check if it's already cast
        if (errorVar.includes(' as ') || errorVar === 'undefined') {
          return match;
        }
        return `logger.error(${msg}, ${errorVar} as Error)`;
      }
    );
    
    // Pattern 2: logger.info/warn/debug with objects as second parameter
    // Should pass them in a context object with metadata
    content = content.replace(
      /logger\.(info|warn|debug)\(([^,]+),\s*(\{[^}]+\})\)/g,
      (match, method, msg, obj) => {
        // If the object doesn't have metadata property, wrap it
        if (!obj.includes('metadata:')) {
          return `logger.${method}(${msg}, { metadata: ${obj} })`;
        }
        return match;
      }
    );
    
    // Pattern 3: logger.info/warn/debug with non-object second parameters
    // Should wrap in metadata
    content = content.replace(
      /logger\.(info|warn|debug)\(([^,]+),\s*([^)]+)\)/g,
      (match, method, msg, param) => {
        // Skip if already has metadata or is undefined
        if (param.includes('metadata:') || param.trim() === 'undefined' || param.includes('{')) {
          return match;
        }
        // Skip if it's a simple string continuation
        if (msg.endsWith('"') && param.startsWith('"')) {
          return match;
        }
        // Check if param looks like a variable or expression
        if (/^[a-zA-Z_$]/.test(param.trim())) {
          return `logger.${method}(${msg}, { metadata: { value: ${param} } })`;
        }
        return match;
      }
    );
    
    if (content !== originalContent) {
      fs.writeFileSync(fullPath, content);
      console.log(`✅ Fixed ${filePath}`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

console.log('🔧 Fixing logger usage patterns...\n');

const files = findFilesWithLoggerErrors();
console.log(`Found ${files.length} files to check\n`);

let fixedCount = 0;

for (const file of files) {
  if (fixLoggerUsage(file)) {
    fixedCount++;
  }
}

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log('\n✨ Logger usage fixing complete!');