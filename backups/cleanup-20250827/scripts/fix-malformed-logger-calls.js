#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Fixing malformed logger calls with { metadata: { value: ... syntax\n');

// Find files with the malformed pattern
const result = execSync(
  'grep -r "{ metadata: { value:" src/ --include="*.ts" --include="*.tsx" -l | head -100',
  { encoding: 'utf8', maxBuffer: 1024 * 1024 * 10 }
).trim();

const files = result.split('\n').filter(f => f.trim());

let fixedCount = 0;
let totalFixed = 0;

files.forEach(filePath => {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Fix various malformed patterns
    // Pattern 1: logger.warn("text", { metadata: { value: error } })
    content = content.replace(
      /logger\.(debug|info|warn|error)\((.*?),\s*\{\s*metadata:\s*\{\s*value:\s*(.*?)\s*\}\s*\}\s*\)/gs,
      (match, level, message, value) => {
        // Clean up the message if it ends with a colon
        const cleanMessage = message.trim().endsWith(':') ? message : message + ',';
        return `logger.${level}(${cleanMessage} ${value})`;
      }
    );
    
    // Pattern 2: "text:", { metadata: { value: something } }
    content = content.replace(
      /"([^"]+)",\s*\{\s*metadata:\s*\{\s*value:\s*(.*?)\s*\}\s*\}/g,
      (match, text, value) => {
        return `"${text}", ${value}`;
      }
    );
    
    if (content !== originalContent) {
      fs.writeFileSync(fullPath, content);
      console.log(`✅ Fixed: ${filePath}`);
      fixedCount++;
      
      // Count how many replacements were made
      const diff = originalContent.match(/\{ metadata: \{ value:/g) || [];
      const remaining = content.match(/\{ metadata: \{ value:/g) || [];
      totalFixed += diff.length - remaining.length;
    }
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
  }
});

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log(`🔧 Total replacements: ${totalFixed}`);
console.log('\n✨ Logger syntax fixing complete!');