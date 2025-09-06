#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const glob = require('glob');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m'
};

// Common type mappings for 'any' replacement
const typeReplacements = {
  // Common patterns
  'error: any': 'error: Error | unknown',
  'data: any': 'data: unknown',
  'response: any': 'response: Response',
  'params: any[]': 'params: unknown[]',
  'args: any[]': 'args: unknown[]',
  'value: any': 'value: unknown',
  'result: any': 'result: unknown',
  'item: any': 'item: unknown',
  'element: any': 'element: HTMLElement | unknown',
  'event: any': 'event: Event | unknown',
  'req: any': 'req: Request',
  'res: any': 'res: Response',
  'ctx: any': 'ctx: unknown',
  'props: any': 'props: Record<string, unknown>',
  'state: any': 'state: unknown',
  'options: any': 'options: Record<string, unknown>',
  'config: any': 'config: Record<string, unknown>',
  'metadata: any': 'metadata: Record<string, unknown>',
  'query: any': 'query: Record<string, string | string[]>',
  'body: any': 'body: unknown',
  'headers: any': 'headers: HeadersInit',
  'user: any': 'user: User | null',
  'session: any': 'session: Session | null',
  
  // Function parameters
  '(e: any)': '(e: unknown)',
  '(err: any)': '(err: Error | unknown)',
  '(data: any)': '(data: unknown)',
  '(value: any)': '(value: unknown)',
  '(item: any)': '(item: unknown)',
  
  // Array types
  ': any[]': ': unknown[]',
  'Array<any>': 'Array<unknown>',
  
  // Object types
  ': { [key: string]: any }': ': Record<string, unknown>',
  ': Record<string, any>': ': Record<string, unknown>',
  
  // Promise types
  'Promise<any>': 'Promise<unknown>',
  
  // React types
  'React.FC<any>': 'React.FC<Record<string, unknown>>',
  'JSX.Element | any': 'JSX.Element | ReactNode',
  
  // As casting
  ' as any': ' as unknown',
};

function fixAnyTypes(filePath, dryRun = false) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let hasChanges = false;
    let changeCount = 0;

    // Skip type definition files
    if (filePath.endsWith('.d.ts') || filePath.includes('types/database.types.ts')) {
      return { success: true, changed: false };
    }

    // Apply replacements
    for (const [pattern, replacement] of Object.entries(typeReplacements)) {
      const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      const matches = content.match(regex);
      if (matches) {
        content = content.replace(regex, replacement);
        hasChanges = true;
        changeCount += matches.length;
      }
    }

    // Special handling for function signatures
    content = content.replace(/\(([^)]*): any\)/g, (match, param) => {
      hasChanges = true;
      changeCount++;
      return `(${param}: unknown)`;
    });

    // Handle standalone : any
    content = content.replace(/: any(?![a-zA-Z])/g, ': unknown');

    if (hasChanges && !dryRun) {
      fs.writeFileSync(filePath, content, 'utf8');
      return { success: true, changed: true, changeCount };
    }

    return { success: true, changed: hasChanges, changeCount };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const targetPath = args.find(arg => !arg.startsWith('--')) || 'src';
  
  console.log(`${colors.cyan}🔍 Searching for 'any' types in: ${targetPath}${colors.reset}`);
  if (dryRun) {
    console.log(`${colors.yellow}🔧 DRY RUN MODE - No files will be modified${colors.reset}`);
  }

  // Find all TypeScript files
  const pattern = path.join(targetPath, '**/*.{ts,tsx}');
  const files = glob.sync(pattern, {
    ignore: ['**/node_modules/**', '**/dist/**', '**/*.d.ts', '**/types/database.types.ts']
  });

  console.log(`${colors.cyan}📁 Found ${files.length} files to process${colors.reset}`);

  let totalChanges = 0;
  let filesChanged = 0;
  const changedFiles = [];

  for (const file of files) {
    const result = fixAnyTypes(file, dryRun);
    
    if (result.success && result.changed) {
      filesChanged++;
      totalChanges += result.changeCount;
      changedFiles.push({ file, changes: result.changeCount });
      console.log(`${colors.green}✓${colors.reset} ${file} (${result.changeCount} changes)`);
    } else if (!result.success) {
      console.log(`${colors.red}✗${colors.reset} ${file}: ${result.error}`);
    }
  }

  // Summary
  console.log('\n' + colors.cyan + '📊 Summary' + colors.reset);
  console.log('─'.repeat(50));
  console.log(`${colors.green}✓ Files with 'any' fixed: ${filesChanged}${colors.reset}`);
  console.log(`${colors.yellow}✓ Total 'any' replacements: ${totalChanges}${colors.reset}`);
  
  if (dryRun) {
    console.log(`\n${colors.yellow}This was a dry run. To apply changes, run without --dry-run flag${colors.reset}`);
    
    // Show top files with most changes
    if (changedFiles.length > 0) {
      console.log(`\n${colors.cyan}Top files with most 'any' types:${colors.reset}`);
      changedFiles
        .sort((a, b) => b.changes - a.changes)
        .slice(0, 10)
        .forEach(({ file, changes }) => {
          console.log(`  ${changes} - ${file}`);
        });
    }
  } else if (filesChanged > 0) {
    console.log(`\n${colors.green}✅ Successfully replaced 'any' types in ${filesChanged} files${colors.reset}`);
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(`${colors.red}Fatal error:${colors.reset}`, error);
    process.exit(1);
  });
}

module.exports = { fixAnyTypes };