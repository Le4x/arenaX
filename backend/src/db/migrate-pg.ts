/**
 * Migration script for PostgreSQL only
 * Usage: pnpm exec tsx src/db/migrate-pg.ts
 */

import 'dotenv/config';
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

async function migrate() {
  const DATABASE_URL = process.env.DATABASE_URL;

  if (!DATABASE_URL) {
    console.error('❌ DATABASE_URL not set in .env file');
    process.exit(1);
  }

  console.log('📊 Running PostgreSQL migrations...');
  console.log(`🔗 Connecting to: ${DATABASE_URL.replace(/:[^:]*@/, ':***@')}`);

  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    // Test connection
    await pool.query('SELECT 1');
    console.log('✅ PostgreSQL connection successful');

    // Read schema file
    const schemaPath = path.join(__dirname, 'schema.sql');

    if (!fs.existsSync(schemaPath)) {
      throw new Error(`schema.sql not found at ${schemaPath}`);
    }

    const schema = fs.readFileSync(schemaPath, 'utf-8');

    console.log('📄 Executing schema.sql...');

    // Execute schema
    await pool.query(schema);

    console.log('✅ PostgreSQL migrations completed successfully!');
    console.log('');
    console.log('📋 Tables created:');

    // List tables
    const result = await pool.query(`
      SELECT tablename
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY tablename
    `);

    result.rows.forEach((row: any, index: number) => {
      console.log(`   ${index + 1}. ${row.tablename}`);
    });

    console.log('');
    console.log('🎉 Database ready to use!');

    await pool.end();
    process.exit(0);

  } catch (error: any) {
    console.error('❌ Migration error:', error.message);

    if (error.code === 'ECONNREFUSED') {
      console.error('');
      console.error('💡 Tip: Make sure PostgreSQL is running:');
      console.error('   sudo systemctl start postgresql');
    } else if (error.code === '28P01') {
      console.error('');
      console.error('💡 Tip: Check your DATABASE_URL credentials in .env');
    } else if (error.code === '3D000') {
      console.error('');
      console.error('💡 Tip: Create the database first:');
      console.error('   sudo -u postgres psql');
      console.error('   CREATE DATABASE arena_live;');
    }

    await pool.end();
    process.exit(1);
  }
}

migrate();
