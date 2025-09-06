const { Client } = require('pg');

async function testConnection() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL || "postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform?schema=public"
  });

  try {
    console.log('🔄 Connecting to database...');
    await client.connect();
    
    // Test query
    const result = await client.query('SELECT current_database(), current_user, version()');
    console.log('✅ Database connected successfully!');
    console.log('📊 Database info:', {
      database: result.rows[0].current_database,
      user: result.rows[0].current_user,
      version: result.rows[0].version.split(',')[0]
    });
    
    // Check if tables exist
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
      LIMIT 10
    `);
    
    console.log('📋 Sample tables:', tablesResult.rows.map(r => r.table_name));
    
    // Check campaigns table
    const campaignCount = await client.query('SELECT COUNT(*) FROM campaigns');
    console.log('📈 Campaigns count:', campaignCount.rows[0].count);
    
    await client.end();
    console.log('✅ All database checks passed!');
    return true;
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    await client.end();
    return false;
  }
}

testConnection();