#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const filesToFix = [
  'src/app/admin/content/page.tsx',
  'src/app/api/admin/campaigns/[id]/route.ts',
  'src/app/business/campaigns/new/page.tsx',
  'src/app/business/campaigns/[id]/edit/page.tsx'
];

function fixFile(filePath) {
  try {
    const fullPath = path.join(process.cwd(), filePath);
    
    if (!fs.existsSync(fullPath)) {
      console.log(`⚠️  File not found: ${filePath}`);
      return false;
    }
    
    let content = fs.readFileSync(fullPath, 'utf8');
    const originalContent = content;
    
    // Fix pattern: { metadata: { value: var1, "key2": var2 } }
    // Should be: { metadata: { value: var1, key2: var2 } }
    content = content.replace(
      /\{\s*metadata:\s*\{\s*value:\s*([^,}]+),\s*"([^"]+)":\s*([^}]+)\s*\}\s*\}/g,
      '{ metadata: { value: $1, $2: $3 } }'
    );
    
    // Fix pattern: response.status, response.statusText
    // Should be: response.status, statusText: response.statusText
    content = content.replace(
      /\{\s*metadata:\s*\{\s*value:\s*response\.status,\s*response\.statusText\s*\}\s*\}/g,
      '{ metadata: { value: response.status, statusText: response.statusText } }'
    );
    
    // Fix pattern: formData.budgetType, "Budget:", formData.budget,
    // Should be: formData.budgetType, budget: formData.budget
    content = content.replace(
      /\{\s*metadata:\s*\{\s*value:\s*([^,}]+),\s*\n?\s*"([^"]+)":\s*\n?\s*([^,}]+),?\s*\}\s*\}/g,
      '{ metadata: { value: $1, $2: $3 } }'
    );
    
    // Fix pattern: campaignData.budget, "Type:", typeof campaignData.budget,
    // Should be: campaignData.budget, type: typeof campaignData.budget
    content = content.replace(
      /\{\s*metadata:\s*\{\s*value:\s*([^,}]+),\s*\n?\s*"Type:":\s*\n?\s*([^,}]+),?\s*\}\s*\}/g,
      '{ metadata: { value: $1, type: $2 } }'
    );
    
    // Fix broken try-catch blocks with incorrect error handling
    content = content.replace(
      /catch\s*\(error\)\s*\{\s*logger\.error\([^)]+\);\s*return\s+NextResponse\.json\(\s*\{\s*error:\s*error\.message\s*\|\|\s*"[^"]+"\s*\}\s*\{\s*status:\s*500\s*\}\s*\)/g,
      'catch (error) {\n    logger.error($1, error as Error);\n    return NextResponse.json(\n      { error: (error as Error).message || "$2" },\n      { status: 500 }\n    );'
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

console.log('🔧 Fixing final syntax errors...\n');

let fixedCount = 0;

for (const file of filesToFix) {
  if (fixFile(file)) {
    fixedCount++;
  }
}

console.log('\n📊 Summary:');
console.log(`✅ Fixed: ${fixedCount} files`);
console.log('\n✨ Syntax error fixing complete!');