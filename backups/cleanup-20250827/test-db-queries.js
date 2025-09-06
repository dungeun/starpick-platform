// Quick test to validate database connection and basic queries
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: "postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform"
});

async function testQueries() {
  try {
    console.log('🔍 Testing basic database queries...');
    
    // Test agency_profiles
    const agencyResult = await pool.query('SELECT id, user_id, company_name, verified FROM agency_profiles LIMIT 5');
    console.log('✅ agency_profiles:', agencyResult.rows.length, 'records');
    
    // Test entertainer_profiles  
    const entertainerResult = await pool.query('SELECT id, user_id, stage_name, category FROM entertainer_profiles LIMIT 5');
    console.log('✅ entertainer_profiles:', entertainerResult.rows.length, 'records');
    
    // Test event_requests
    const eventResult = await pool.query('SELECT id, title, status FROM event_requests LIMIT 5');
    console.log('✅ event_requests:', eventResult.rows.length, 'records');
    
  } catch (error) {
    console.error('❌ Database query error:', error.message);
  } finally {
    await pool.end();
  }
}

testQueries();