#!/usr/bin/env node

const { Pool } = require('pg');
require('dotenv').config({ path: '.env.development' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false
});

async function testConnection() {
  try {
    console.log('Testing database connection...');
    console.log('DATABASE_URL:', process.env.DATABASE_URL);
    
    const client = await pool.connect();
    console.log('✅ Connected to database');
    
    // Test ui_sections table
    const result = await client.query('SELECT * FROM ui_sections LIMIT 5');
    console.log(`Found ${result.rows.length} UI sections:`);
    result.rows.forEach(section => {
      console.log(`- ID: ${section.id}, sectionId: ${section.sectionId || section.sectionid}, title: ${section.title}`);
    });
    
    client.release();
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    console.error('Full error:', error);
  } finally {
    await pool.end();
  }
}

testConnection();