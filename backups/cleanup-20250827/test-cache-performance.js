// Performance test for JSON cache vs API
const fs = require('fs');

async function testCachePerformance() {
  console.log('🚀 Testing campaign loading performance...\n');
  
  const campaignId = 'cmel28qoe0001a5c4ui5uxgu5';
  const baseUrl = 'http://localhost:3000';
  
  // Test 1: JSON Cache
  console.log('📦 Test 1: Loading from JSON Cache');
  const cacheStart = Date.now();
  try {
    const cacheResponse = await fetch(`${baseUrl}/cache/campaigns.json`);
    const cacheData = await cacheResponse.json();
    const campaign = cacheData.all.find(c => c.id === campaignId);
    const cacheTime = Date.now() - cacheStart;
    console.log(`✅ Cache load time: ${cacheTime}ms`);
    console.log(`   Found campaign: ${campaign ? campaign.title : 'Not found'}`);
  } catch (error) {
    console.error('❌ Cache load failed:', error.message);
  }
  
  console.log();
  
  // Test 2: Direct API
  console.log('🌐 Test 2: Loading from API');
  const apiStart = Date.now();
  try {
    const apiResponse = await fetch(`${baseUrl}/api/campaigns/${campaignId}`);
    const apiData = await apiResponse.json();
    const apiTime = Date.now() - apiStart;
    console.log(`✅ API load time: ${apiTime}ms`);
    console.log(`   Found campaign: ${apiData.title || 'Not found'}`);
  } catch (error) {
    console.error('❌ API load failed:', error.message);
  }
  
  console.log();
  
  // Test 3: Page Load
  console.log('📄 Test 3: Full Page Load');
  const pageStart = Date.now();
  try {
    const pageResponse = await fetch(`${baseUrl}/campaigns/${campaignId}/redesigned`);
    await pageResponse.text();
    const pageTime = Date.now() - pageStart;
    console.log(`✅ Page load time: ${pageTime}ms`);
  } catch (error) {
    console.error('❌ Page load failed:', error.message);
  }
  
  console.log('\n📊 Performance Summary:');
  console.log('='.repeat(40));
  
  // Check cache file size
  const cacheStats = fs.statSync('./public/cache/campaigns.json');
  console.log(`Cache file size: ${(cacheStats.size / 1024).toFixed(2)} KB`);
  console.log(`Cache last updated: ${cacheStats.mtime.toLocaleString()}`);
}

testCachePerformance();