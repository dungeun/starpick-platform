/**
 * Simple Database Connection Test (JavaScript)
 * PostgreSQL 직접 연결 모듈 연결 테스트
 */

const { Pool } = require('pg');

async function testDatabaseConnection() {
  console.log('🚀 Starting direct PostgreSQL connection test...');
  
  // Test direct PostgreSQL connection using the same config as our module
  const connectionString = process.env.DATABASE_URL;
  
  if (!connectionString) {
    console.error('❌ DATABASE_URL environment variable not found');
    return false;
  }

  console.log('🔍 Connection string found, testing connection...');
  
  const pool = new Pool({
    connectionString: connectionString,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });

  try {
    // Test 1: Basic connection
    console.log('\n🔌 Testing basic connection...');
    const client = await pool.connect();
    console.log('✅ Basic connection successful');
    
    // Test 2: Simple query
    console.log('\n📊 Testing simple query...');
    const result = await client.query('SELECT 1 as test');
    console.log(`✅ Simple query successful: ${JSON.stringify(result.rows[0])}`);
    
    // Test 3: Database info
    console.log('\n🗄️ Getting database info...');
    const dbInfo = await client.query('SELECT current_database(), version()');
    console.log(`✅ Database: ${dbInfo.rows[0].current_database}`);
    console.log(`✅ Version: ${dbInfo.rows[0].version.substring(0, 50)}...`);
    
    // Test 4: Check if our tables exist
    console.log('\n📋 Checking table existence...');
    const tableCheck = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('users', 'campaigns', 'categories')
      ORDER BY table_name
    `);
    
    console.log(`✅ Found tables: ${tableCheck.rows.map(r => r.table_name).join(', ')}`);
    
    // Test 5: Simple count queries if tables exist
    if (tableCheck.rows.length > 0) {
      console.log('\n🔢 Testing count queries...');
      
      for (const table of tableCheck.rows) {
        try {
          const countResult = await client.query(`SELECT COUNT(*) as count FROM ${table.table_name}`);
          console.log(`✅ ${table.table_name}: ${countResult.rows[0].count} records`);
        } catch (error) {
          console.log(`⚠️ ${table.table_name}: Unable to count (${error.message})`);
        }
      }
    }
    
    // Test 6: Connection pool stats
    console.log('\n📈 Connection pool stats...');
    console.log(`✅ Total connections: ${pool.totalCount}`);
    console.log(`✅ Idle connections: ${pool.idleCount}`);
    console.log(`✅ Waiting clients: ${pool.waitingCount}`);
    
    client.release();
    
    // Success summary
    console.log('\n✅ DATABASE CONNECTION SUCCESS!');
    console.log('PostgreSQL direct connection is working correctly.');
    console.log('Database migration infrastructure is ready.');
    
    return true;

  } catch (error) {
    console.error('\n❌ DATABASE CONNECTION FAILED!');
    console.error('Error:', error.message);
    
    if (error.code) {
      console.error('Error Code:', error.code);
    }
    
    if (error.code === 'ECONNREFUSED') {
      console.error('\n💡 Troubleshooting:');
      console.error('- Check if PostgreSQL container is running: podman ps | grep postgres');
      console.error('- Check if port 5433 is accessible');
      console.error('- Verify DATABASE_URL in .env.local');
    }
    
    return false;
  } finally {
    // Cleanup
    try {
      await pool.end();
      console.log('\n🔌 Connection pool closed');
    } catch (error) {
      console.warn('⚠️ Warning: Error closing connection pool');
    }
  }
}

// Run the test
if (require.main === module) {
  // Load environment variables
  require('dotenv').config({ path: '.env.local' });
  
  testDatabaseConnection()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = testDatabaseConnection;