#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const glob = require('glob');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m'
};

function fixDuplicateImports(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    const seenImports = new Set();
    const fixedLines = [];
    let hasChanges = false;

    for (let line of lines) {
      // Check if it's a logger import
      if (line.includes("import { logger }") && line.includes("production-logger")) {
        const importStatement = line.trim();
        if (seenImports.has('logger')) {
          // Skip duplicate import
          hasChanges = true;
          continue;
        }
        seenImports.add('logger');
        // Fix malformed import paths
        if (line.includes('.//production-logger')) {
          line = line.replace('.//production-logger', './production-logger');
          hasChanges = true;
        }
      }
      fixedLines.push(line);
    }

    if (hasChanges) {
      fs.writeFileSync(filePath, fixedLines.join('\n'), 'utf8');
      return { success: true, changed: true };
    }
    return { success: true, changed: false };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

function main() {
  const files = glob.sync('src/**/*.{ts,tsx}');
  let fixedCount = 0;

  console.log(`${colors.yellow}Fixing duplicate imports in ${files.length} files...${colors.reset}`);

  for (const file of files) {
    const result = fixDuplicateImports(file);
    if (result.changed) {
      fixedCount++;
      console.log(`${colors.green}✓${colors.reset} Fixed ${file}`);
    }
  }

  console.log(`\n${colors.green}✅ Fixed ${fixedCount} files${colors.reset}`);
}

main();