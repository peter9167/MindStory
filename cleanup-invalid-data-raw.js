// 잘못된 SelfObservation 데이터 정리 스크립트 (Raw SQL)
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function cleanup() {
  try {
    console.log('잘못된 데이터 정리 시작...\n');

    // Raw SQL로 sessionId가 빈 문자열인 데이터 삭제
    const result = await prisma.$executeRaw`
      DELETE FROM "self_observations"
      WHERE "session_id" = ''
    `;

    console.log('✅ 삭제 완료:', result, '개\n');
    console.log('이제 페이지를 새로고침하고 날짜를 변경해보세요.');
  } catch (error) {
    console.error('❌ 에러 발생:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

cleanup();
