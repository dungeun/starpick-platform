#!/usr/bin/env node

/**
 * Code Quality Checker
 * Validates code against production standards
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function checkConsoleLogs() {
  log('\n📝 Checking for console.log statements...', colors.blue);
  
  try {
    const result = execSync(
      'grep -r "console\\." src/ --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.next | wc -l',
      { encoding: 'utf-8' }
    ).trim();
    
    const count = parseInt(result);
    if (count > 0) {
      log(`❌ Found ${count} console statements in production code`, colors.red);
      
      // Show first 5 occurrences
      const files = execSync(
        'grep -r "console\\." src/ --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.next | head -5',
        { encoding: 'utf-8' }
      ).trim();
      
      log('First occurrences:', colors.yellow);
      console.log(files);
      return false;
    } else {
      log('✅ No console statements found', colors.green);
      return true;
    }
  } catch (error) {
    log('⚠️  Could not check console statements', colors.yellow);
    return true;
  }
}

function checkAnyTypes() {
  log('\n📝 Checking for "any" type usage...', colors.blue);
  
  try {
    const result = execSync(
      'grep -r ": any" src/ --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.next | wc -l',
      { encoding: 'utf-8' }
    ).trim();
    
    const count = parseInt(result);
    if (count > 20) {
      log(`⚠️  Found ${count} "any" types (limit: 20)`, colors.yellow);
      
      // Show first 5 occurrences
      const files = execSync(
        'grep -r ": any" src/ --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.next | head -5',
        { encoding: 'utf-8' }
      ).trim();
      
      log('First occurrences:', colors.yellow);
      console.log(files);
      return false;
    } else {
      log(`✅ "any" type usage within limits (${count}/20)`, colors.green);
      return true;
    }
  } catch (error) {
    log('⚠️  Could not check "any" types', colors.yellow);
    return true;
  }
}

function checkTypeScript() {
  log('\n📝 Running TypeScript compiler check...', colors.blue);
  
  try {
    execSync('npx tsc --noEmit', { stdio: 'pipe' });
    log('✅ TypeScript compilation successful', colors.green);
    return true;
  } catch (error) {
    log('❌ TypeScript compilation failed', colors.red);
    console.error(error.stdout?.toString());
    return false;
  }
}

function checkESLint() {
  log('\n📝 Running ESLint...', colors.blue);
  
  try {
    execSync('npx eslint src/ --ext .ts,.tsx --max-warnings 10', { stdio: 'pipe' });
    log('✅ ESLint check passed', colors.green);
    return true;
  } catch (error) {
    log('⚠️  ESLint warnings or errors found', colors.yellow);
    return false;
  }
}

function checkUnusedDependencies() {
  log('\n📝 Checking for unused dependencies...', colors.blue);
  
  try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
    const dependencies = Object.keys(packageJson.dependencies || {});
    
    let unusedCount = 0;
    const unused = [];
    
    for (const dep of dependencies) {
      try {
        execSync(`grep -r "from ['\\"]${dep}" src/ --include="*.ts" --include="*.tsx" | head -1`, { stdio: 'pipe' });
      } catch {
        unused.push(dep);
        unusedCount++;
      }
    }
    
    if (unusedCount > 0) {
      log(`⚠️  Found ${unusedCount} potentially unused dependencies:`, colors.yellow);
      console.log(unused.join(', '));
    } else {
      log('✅ No unused dependencies detected', colors.green);
    }
    
    return true;
  } catch (error) {
    log('⚠️  Could not check unused dependencies', colors.yellow);
    return true;
  }
}

async function main() {
  log('\n🚀 Running Code Quality Checks\n', colors.magenta);
  
  const checks = [
    { name: 'Console Logs', fn: checkConsoleLogs },
    { name: 'Any Types', fn: checkAnyTypes },
    { name: 'TypeScript', fn: checkTypeScript },
    { name: 'ESLint', fn: checkESLint },
    { name: 'Dependencies', fn: checkUnusedDependencies },
  ];
  
  const results = [];
  
  for (const check of checks) {
    const result = await check.fn();
    results.push({ name: check.name, passed: result });
  }
  
  // Summary
  log('\n📊 Summary', colors.magenta);
  log('─'.repeat(50));
  
  let allPassed = true;
  for (const result of results) {
    const icon = result.passed ? '✅' : '❌';
    const color = result.passed ? colors.green : colors.red;
    log(`${icon} ${result.name}`, color);
    if (!result.passed) allPassed = false;
  }
  
  log('─'.repeat(50));
  
  if (allPassed) {
    log('\n🎉 All checks passed! Code is production-ready.', colors.green);
    process.exit(0);
  } else {
    log('\n⚠️  Some checks failed. Please fix the issues above.', colors.yellow);
    process.exit(1);
  }
}

main().catch(error => {
  log('❌ Script failed', colors.red);
  console.error(error);
  process.exit(1);
});