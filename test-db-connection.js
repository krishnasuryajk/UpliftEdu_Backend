/**
 * Database Connection Test Script
 * Run: node test-db-connection.js
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'upliftedu_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 5000,
});

console.log('\n🔍 Testing Database Connection...\n');
console.log('Configuration:');
console.log(`  Host: ${process.env.DB_HOST || 'localhost'}`);
console.log(`  Port: ${process.env.DB_PORT || 5432}`);
console.log(`  Database: ${process.env.DB_NAME || 'upliftedu_db'}`);
console.log(`  User: ${process.env.DB_USER || 'postgres'}`);
console.log(`  Password: ${process.env.DB_PASSWORD ? '***' : 'NOT SET'}\n`);

pool.query('SELECT NOW() as current_time, current_database() as database_name, current_user as user_name')
  .then((result) => {
    console.log('✅ Connection Successful!\n');
    console.log('Database Info:');
    console.log(`  Current Time: ${result.rows[0].current_time}`);
    console.log(`  Database: ${result.rows[0].database_name}`);
    console.log(`  User: ${result.rows[0].user_name}\n`);
    
    // Test if tables exist
    return pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
  })
  .then((result) => {
    if (result.rows.length > 0) {
      console.log('📊 Existing Tables:');
      result.rows.forEach(row => {
        console.log(`  - ${row.table_name}`);
      });
    } else {
      console.log('⚠️  No tables found. Run migrations to create tables.');
    }
    console.log('\n✅ Database connection test completed successfully!\n');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Connection Failed!\n');
    console.error('Error Details:');
    console.error(`  Message: ${error.message}`);
    console.error(`  Code: ${error.code || 'N/A'}\n`);
    
    if (error.message.includes('password authentication failed')) {
      console.error('🔧 Fix: Update DB_PASSWORD in .env file with correct PostgreSQL password\n');
    } else if (error.message.includes('does not exist')) {
      console.error('🔧 Fix: Create the database:\n');
      console.error('  psql -U postgres');
      console.error('  CREATE DATABASE upliftedu_db;\n');
    } else if (error.message.includes('ECONNREFUSED')) {
      console.error('🔧 Fix: Check if PostgreSQL service is running\n');
    }
    
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });

