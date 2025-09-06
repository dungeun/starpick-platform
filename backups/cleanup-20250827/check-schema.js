// Check actual database schema columns
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: "postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform"
});

async function checkSchema() {
  try {
    console.log('🔍 Checking actual column names...');
    
    // Check agency_profiles columns
    const agencyColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'agency_profiles' 
      ORDER BY ordinal_position
    `);
    console.log('\n📋 agency_profiles columns:');
    agencyColumns.rows.forEach(row => console.log('  -', row.column_name, '(' + row.data_type + ')'));
    
    // Check entertainer_profiles columns  
    const entertainerColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'entertainer_profiles' 
      ORDER BY ordinal_position
    `);
    console.log('\n🎭 entertainer_profiles columns:');
    entertainerColumns.rows.forEach(row => console.log('  -', row.column_name, '(' + row.data_type + ')'));
    
    // Check event_requests columns
    const eventColumns = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'event_requests' 
      ORDER BY ordinal_position
    `);
    console.log('\n🎪 event_requests columns:');
    eventColumns.rows.forEach(row => console.log('  -', row.column_name, '(' + row.data_type + ')'));
    
  } catch (error) {
    console.error('❌ Schema check error:', error.message);
  } finally {
    await pool.end();
  }
}

checkSchema();