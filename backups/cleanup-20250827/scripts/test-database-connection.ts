/**
 * Simple Database Connection Test
 * PostgreSQL 직접 연결 모듈 연결 테스트
 */

// Use require to avoid ES module issues
const { database } = require('../src/lib/db/index-new');

async function testDatabaseConnection() {
  console.log('🚀 Starting database connection test...');
  
  try {
    // Test 1: Basic connection health
    console.log('\n🔍 Testing database connection health...');
    const healthResult = await database.health.check();
    console.log('✅ Database health check passed:', healthResult);

    // Test 2: Simple query test
    console.log('\n📊 Testing simple queries...');
    const campaignCount = await database.campaign.count();
    console.log(`✅ Campaign count query: ${campaignCount} campaigns found`);

    const userCount = await database.user.count();
    console.log(`✅ User count query: ${userCount} users found`);

    // Test 3: Complex query test
    console.log('\n🔍 Testing complex queries...');
    const campaigns = await database.campaign.findMany({
      limit: 5,
      select: ['id', 'title', 'status', 'platforms']
    });
    console.log(`✅ Campaign list query: Retrieved ${campaigns.length} campaigns`);

    // Test 4: Database metrics
    console.log('\n📈 Getting database metrics...');
    const connectionStats = await database.metrics.getConnectionStats();
    console.log('✅ Connection stats:', connectionStats);

    // Success summary
    console.log('\n✅ DATABASE CONNECTION SUCCESS!');
    console.log('All database operations completed successfully.');
    console.log('PostgreSQL migration is working correctly.');

    return true;

  } catch (error: any) {
    console.error('\n❌ DATABASE CONNECTION FAILED!');
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
    return false;
  } finally {
    // Cleanup
    try {
      await database.$disconnect();
      console.log('\n🔌 Database connection closed');
    } catch (error) {
      console.warn('⚠️ Warning: Error closing database connection');
    }
  }
}

// Run the test
if (require.main === module) {
  testDatabaseConnection()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Test execution failed:', error);
      process.exit(1);
    });
}

export default testDatabaseConnection;