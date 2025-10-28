// 잘못된 SelfObservation 데이터 정리 스크립트
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function cleanup() {
  try {
    console.log('잘못된 데이터 검색 중...');

    // sessionId가 빈 문자열인 데이터 확인
    const invalidRecords = await prisma.selfObservation.findMany({
      where: {
        sessionId: ''
      },
      select: {
        id: true,
        sessionId: true,
        userId: true,
        observationDate: true
      }
    });

    console.log('발견된 잘못된 데이터:', invalidRecords.length, '개');
    invalidRecords.forEach((record, index) => {
      console.log(`  ${index + 1}. ID: ${record.id}, sessionId: "${record.sessionId}", userId: "${record.userId}"`);
    });

    if (invalidRecords.length > 0) {
      // 삭제 실행
      const result = await prisma.selfObservation.deleteMany({
        where: {
          sessionId: ''
        }
      });

      console.log('\n✅ 삭제 완료:', result.count, '개');
    } else {
      console.log('\n✅ 정리할 데이터가 없습니다.');
    }
  } catch (error) {
    console.error('❌ 에러 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

cleanup();
