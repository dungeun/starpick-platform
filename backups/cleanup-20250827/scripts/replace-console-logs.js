#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const glob = require('glob');

// 색상 코드
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  red: '\x1b[31m',
  cyan: '\x1b[36m'
};

// 제외할 디렉토리와 파일
const excludePaths = [
  'node_modules',
  'dist',
  'build',
  '.next',
  'backups',
  'scripts',
  'test',
  'tests',
  '*.test.ts',
  '*.test.tsx',
  '*.spec.ts',
  '*.spec.tsx'
];

// logger import 문 생성
const getLoggerImport = (filePath) => {
  const relativePath = path.relative(path.dirname(filePath), path.join(process.cwd(), 'src/lib/logger'));
  const importPath = relativePath.startsWith('.') ? relativePath : `./${relativePath}`;
  return `import { logger } from '${importPath}/production-logger';`;
};

// console 메서드를 logger 메서드로 매핑
const methodMapping = {
  'console.log': 'logger.info',
  'console.error': 'logger.error',
  'console.warn': 'logger.warn',
  'console.debug': 'logger.debug',
  'console.info': 'logger.info',
  'console.trace': 'logger.debug',
  'console.dir': 'logger.debug',
  'console.table': 'logger.debug',
  'console.time': '// logger.measure',
  'console.timeEnd': '// timer.end',
};

function replaceConsoleInFile(filePath, dryRun = false) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    let hasChanges = false;
    let needsLoggerImport = false;

    // Check if file already has logger import
    const hasLoggerImport = content.includes("from '@/lib/logger/production-logger'") ||
                           content.includes('from "@/lib/logger/production-logger"') ||
                           content.includes("from '../lib/logger/production-logger'") ||
                           content.includes('from "../lib/logger/production-logger"');

    // Replace console methods
    Object.entries(methodMapping).forEach(([consoleMethod, loggerMethod]) => {
      const regex = new RegExp(`\\b${consoleMethod.replace('.', '\\.')}\\(`, 'g');
      if (content.match(regex)) {
        hasChanges = true;
        if (!hasLoggerImport && !loggerMethod.startsWith('//')) {
          needsLoggerImport = true;
        }
        content = content.replace(regex, `${loggerMethod}(`);
      }
    });

    // Special handling for console.assert
    content = content.replace(/\bconsole\.assert\(/g, '// console.assert(');
    
    // Add logger import if needed
    if (needsLoggerImport && !hasLoggerImport) {
      // Find the right place to insert import
      const importRegex = /^import\s+.*?;?\s*$/gm;
      const imports = content.match(importRegex);
      
      if (imports && imports.length > 0) {
        // Add after last import
        const lastImport = imports[imports.length - 1];
        const lastImportIndex = content.lastIndexOf(lastImport);
        const insertPosition = lastImportIndex + lastImport.length;
        content = content.slice(0, insertPosition) + 
                 '\n' + getLoggerImport(filePath) + 
                 content.slice(insertPosition);
      } else {
        // Add at the beginning of file
        content = getLoggerImport(filePath) + '\n\n' + content;
      }
    }

    if (hasChanges) {
      if (!dryRun) {
        fs.writeFileSync(filePath, content, 'utf8');
        return { success: true, changed: true };
      }
      return { success: true, changed: true, preview: content.slice(0, 500) };
    }
    
    return { success: true, changed: false };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const targetPath = args.find(arg => !arg.startsWith('--')) || 'src';
  
  console.log(`${colors.cyan}🔍 Searching for TypeScript/TSX files in: ${targetPath}${colors.reset}`);
  if (dryRun) {
    console.log(`${colors.yellow}🔧 DRY RUN MODE - No files will be modified${colors.reset}`);
  }

  // Find all TypeScript files
  const pattern = path.join(targetPath, '**/*.{ts,tsx}');
  const files = glob.sync(pattern, {
    ignore: excludePaths.map(p => path.join('**', p, '**'))
  });

  console.log(`${colors.blue}📁 Found ${files.length} files to process${colors.reset}`);

  let successCount = 0;
  let changeCount = 0;
  let errorCount = 0;
  const errors = [];

  for (const file of files) {
    const result = replaceConsoleInFile(file, dryRun);
    
    if (result.success) {
      successCount++;
      if (result.changed) {
        changeCount++;
        console.log(`${colors.green}✓${colors.reset} ${file}`);
        if (dryRun && result.preview) {
          console.log(`${colors.cyan}  Preview: ${result.preview.slice(0, 100)}...${colors.reset}`);
        }
      }
    } else {
      errorCount++;
      errors.push({ file, error: result.error });
      console.log(`${colors.red}✗${colors.reset} ${file}: ${result.error}`);
    }
  }

  // Summary
  console.log('\n' + colors.bright + '📊 Summary' + colors.reset);
  console.log('─'.repeat(50));
  console.log(`${colors.green}✓ Files processed: ${successCount}${colors.reset}`);
  console.log(`${colors.yellow}✓ Files modified: ${changeCount}${colors.reset}`);
  if (errorCount > 0) {
    console.log(`${colors.red}✗ Errors: ${errorCount}${colors.reset}`);
  }
  
  if (dryRun) {
    console.log(`\n${colors.yellow}This was a dry run. To apply changes, run without --dry-run flag${colors.reset}`);
  } else if (changeCount > 0) {
    console.log(`\n${colors.green}✅ Successfully replaced console.log statements in ${changeCount} files${colors.reset}`);
    console.log(`${colors.cyan}Next steps:${colors.reset}`);
    console.log('1. Run TypeScript compilation: npm run build');
    console.log('2. Run tests: npm test');
    console.log('3. Run quality check: npm run quality:check');
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch(error => {
    console.error(`${colors.red}Fatal error:${colors.reset}`, error);
    process.exit(1);
  });
}

module.exports = { replaceConsoleInFile };