/**
 * StarPick 데이터베이스 비밀번호 업데이트 스크립트
 * 모든 데모 계정의 비밀번호를 업데이트합니다
 */

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function updatePasswords() {
  const client = await pool.connect();
  
  try {
    console.log('🔐 StarPick 계정 비밀번호 업데이트 시작...\n');
    
    // 비밀번호 해싱
    const entertainerPassword = await bcrypt.hash('entertainer2024', 10);
    const clientPassword = await bcrypt.hash('client2024', 10);
    const adminPassword = await bcrypt.hash('admin2024', 10);
    
    // 연예인 계정 업데이트
    console.log('1️⃣ 연예인 계정 비밀번호 업데이트...');
    const entertainerResult = await client.query(
      `UPDATE users 
       SET password = $1 
       WHERE type = 'ENTERTAINER'
       RETURNING email, name`,
      [entertainerPassword]
    );
    console.log(`   ✅ ${entertainerResult.rowCount}개 연예인 계정 업데이트 완료`);
    entertainerResult.rows.forEach(user => {
      console.log(`      - ${user.name} (${user.email})`);
    });
    
    // 클라이언트 계정 업데이트  
    console.log('\n2️⃣ 클라이언트 계정 비밀번호 업데이트...');
    const clientResult = await client.query(
      `UPDATE users 
       SET password = $1 
       WHERE type = 'CLIENT'
       RETURNING email, name`,
      [clientPassword]
    );
    console.log(`   ✅ ${clientResult.rowCount}개 클라이언트 계정 업데이트 완료`);
    clientResult.rows.forEach(user => {
      console.log(`      - ${user.name} (${user.email})`);
    });
    
    // 관리자 계정 업데이트
    console.log('\n3️⃣ 관리자 계정 비밀번호 업데이트...');
    const adminResult = await client.query(
      `UPDATE users 
       SET password = $1 
       WHERE type = 'ADMIN'
       RETURNING email, name`,
      [adminPassword]
    );
    console.log(`   ✅ ${adminResult.rowCount}개 관리자 계정 업데이트 완료`);
    adminResult.rows.forEach(user => {
      console.log(`      - ${user.name} (${user.email})`);
    });
    
    console.log('\n✅ 모든 비밀번호 업데이트 완료!');
    console.log('\n📋 로그인 정보:');
    console.log('   연예인 계정: 모든 연예인 / entertainer2024');
    console.log('   클라이언트 계정: 모든 클라이언트 / client2024');
    console.log('   관리자 계정: admin@starpick.co.kr / admin2024');
    
  } catch (error) {
    console.error('❌ 비밀번호 업데이트 실패:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

updatePasswords();