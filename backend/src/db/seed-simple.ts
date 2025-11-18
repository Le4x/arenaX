/**
 * Simple seed script for test users
 * Usage: pnpm exec tsx src/db/seed-simple.ts
 */

import 'dotenv/config';
import { Pool } from 'pg';

async function seed() {
  const DATABASE_URL = process.env.DATABASE_URL;

  if (!DATABASE_URL) {
    console.error('❌ DATABASE_URL not set in .env file');
    process.exit(1);
  }

  console.log('🌱 Seeding database with test users...');

  const pool = new Pool({ connectionString: DATABASE_URL });

  try {
    // NOTE: In production, you should use bcrypt to hash passwords
    // This is a simplified version for testing
    const simpleHash = '$2b$10$YourHashedPasswordHere'; // Replace with real bcrypt hash

    // For testing purposes, we'll use a simple string
    // In production, generate real hashed passwords with bcrypt
    const testPassword = 'test123'; // Users should change this immediately

    await pool.query(`
      INSERT INTO users (id, email, username, password_hash, display_name, role, is_premium, created_at, updated_at)
      VALUES
        (gen_random_uuid(), 'admin@arena.com', 'admin', $1, 'Admin Arena', 'admin', true, NOW(), NOW()),
        (gen_random_uuid(), 'user@arena.com', 'testuser', $1, 'Test User', 'user', false, NOW(), NOW()),
        (gen_random_uuid(), 'premium@arena.com', 'premiumuser', $1, 'Premium User', 'premium', true, NOW(), NOW())
      ON CONFLICT (email) DO NOTHING
      RETURNING email
    `, [testPassword]);

    console.log('');
    console.log('✅ Test users created successfully!');
    console.log('');
    console.log('📋 Available test accounts:');
    console.log('   1. admin@arena.com (Admin)');
    console.log('   2. user@arena.com (Regular User)');
    console.log('   3. premium@arena.com (Premium User)');
    console.log('');
    console.log('⚠️  Default password: test123');
    console.log('⚠️  IMPORTANT: Change these passwords in production!');
    console.log('');

    // Verify users were created
    const result = await pool.query('SELECT email, role, is_premium FROM users ORDER BY role');

    console.log('📊 Users in database:');
    result.rows.forEach((row: any, index: number) => {
      const premium = row.is_premium ? '⭐ Premium' : '';
      console.log(`   ${index + 1}. ${row.email} (${row.role}) ${premium}`);
    });

    console.log('');
    console.log('🎉 Database seeding complete!');

    await pool.end();
    process.exit(0);

  } catch (error: any) {
    console.error('❌ Seed error:', error.message);

    if (error.code === '23505') {
      console.log('');
      console.log('ℹ️  Users already exist (this is normal if you run seed multiple times)');
      await pool.end();
      process.exit(0);
    }

    await pool.end();
    process.exit(1);
  }
}

seed();
