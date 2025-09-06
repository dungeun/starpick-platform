/**
 * StarPick 데이터베이스 연결 테스트 스크립트
 * PostgreSQL 직접 연결 테스트 (Prisma 사용 안 함)
 */

const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });

// 연결 풀 생성
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

async function testConnection() {
  console.log('🚀 StarPick 데이터베이스 연결 테스트 시작...\n');
  
  let client;
  try {
    // 1. 연결 테스트
    console.log('1️⃣ 데이터베이스 연결 중...');
    client = await pool.connect();
    console.log('✅ 연결 성공!\n');

    // 2. 데이터베이스 정보 확인
    console.log('2️⃣ 데이터베이스 정보 확인...');
    const dbInfo = await client.query('SELECT current_database(), current_user, version()');
    console.log('   데이터베이스:', dbInfo.rows[0].current_database);
    console.log('   사용자:', dbInfo.rows[0].current_user);
    console.log('   PostgreSQL 버전:', dbInfo.rows[0].version.split(' ')[1]);
    console.log('');

    // 3. 테이블 목록 확인
    console.log('3️⃣ 테이블 목록 확인...');
    const tables = await client.query(`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `);
    console.log('   생성된 테이블:');
    tables.rows.forEach(row => {
      console.log(`   - ${row.tablename}`);
    });
    console.log('');

    // 4. 사용자 데이터 확인
    console.log('4️⃣ 사용자 데이터 확인...');
    const users = await client.query('SELECT id, email, name, type FROM users ORDER BY id');
    console.log(`   총 사용자 수: ${users.rows.length}`);
    console.log('   사용자 타입별 분포:');
    
    const userTypes = await client.query(`
      SELECT type, COUNT(*) as count 
      FROM users 
      GROUP BY type 
      ORDER BY type
    `);
    userTypes.rows.forEach(row => {
      console.log(`   - ${row.type}: ${row.count}명`);
    });
    console.log('');

    // 5. 연예인 프로필 확인
    console.log('5️⃣ 연예인 프로필 확인...');
    const entertainers = await client.query(`
      SELECT 
        u.name,
        ep.category,
        ep.price_per_event,
        ep.total_followers,
        ep.rating
      FROM entertainer_profiles ep
      JOIN users u ON ep.user_id = u.id
      ORDER BY ep.total_followers DESC
    `);
    
    console.log(`   등록된 연예인: ${entertainers.rows.length}명`);
    if (entertainers.rows.length > 0) {
      console.log('   인기 연예인 TOP 3:');
      entertainers.rows.slice(0, 3).forEach((ent, idx) => {
        console.log(`   ${idx + 1}. ${ent.name} (${ent.category})`);
        console.log(`      - 팔로워: ${ent.total_followers?.toLocaleString() || 0}`);
        console.log(`      - 평점: ${ent.rating || 0}점`);
        console.log(`      - 이벤트 가격: ${ent.price_per_event?.toLocaleString() || 0}원`);
      });
    }
    console.log('');

    // 6. 이벤트 데이터 확인
    console.log('6️⃣ 이벤트 데이터 확인...');
    const events = await client.query(`
      SELECT status, COUNT(*) as count
      FROM events
      GROUP BY status
      ORDER BY status
    `);
    
    console.log('   이벤트 상태별 현황:');
    if (events.rows.length > 0) {
      events.rows.forEach(row => {
        const statusKr = {
          'PENDING': '대기중',
          'CONFIRMED': '확정',
          'COMPLETED': '완료',
          'CANCELLED': '취소'
        };
        console.log(`   - ${statusKr[row.status] || row.status}: ${row.count}건`);
      });
    } else {
      console.log('   - 등록된 이벤트 없음');
    }
    console.log('');

    // 7. 성능 테스트
    console.log('7️⃣ 쿼리 성능 테스트...');
    const start = Date.now();
    await client.query(`
      SELECT u.*, ep.*, cp.*
      FROM users u
      LEFT JOIN entertainer_profiles ep ON u.id = ep.user_id
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      WHERE u.type IN ('ENTERTAINER', 'CLIENT')
    `);
    const duration = Date.now() - start;
    console.log(`   복잡한 JOIN 쿼리 실행 시간: ${duration}ms`);
    console.log('');

    // 8. 인덱스 확인
    console.log('8️⃣ 인덱스 확인...');
    const indexes = await client.query(`
      SELECT indexname, tablename
      FROM pg_indexes
      WHERE schemaname = 'public'
      AND indexname NOT LIKE '%_pkey'
      ORDER BY tablename, indexname
    `);
    console.log(`   생성된 인덱스: ${indexes.rows.length}개`);
    if (indexes.rows.length > 0) {
      console.log('   주요 인덱스:');
      indexes.rows.slice(0, 5).forEach(idx => {
        console.log(`   - ${idx.tablename}: ${idx.indexname}`);
      });
    }
    console.log('');

    console.log('✅ 모든 테스트 통과! StarPick 데이터베이스가 정상적으로 작동합니다.');

  } catch (error) {
    console.error('❌ 테스트 실패:', error.message);
    console.error('   상세 오류:', error);
    process.exit(1);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

// 테스트 실행
testConnection()
  .then(() => {
    console.log('\n🎉 StarPick 데이터베이스 테스트 완료!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 예상치 못한 오류:', error);
    process.exit(1);
  });