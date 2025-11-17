import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixTimetablePeriodNumbers() {
  try {
    console.log('\n========================================');
    console.log('🔧 시간표 교시 번호 수정 (0교시 → 1교시)');
    console.log('========================================\n');

    // "가나다" 세션 찾기
    const session = await prisma.timeManagementSession.findFirst({
      where: {
        sessionName: '가나다'
      }
    });

    if (!session) {
      console.log('❌ "가나다" 세션을 찾을 수 없습니다.\n');
      return;
    }

    console.log(`세션: ${session.sessionName} (${session.id})\n`);

    // 현재 모든 셀 조회
    const allCells = await prisma.timetableCell.findMany({
      where: {
        sessionId: session.id
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { period: 'asc' }
      ]
    });

    console.log(`📊 현재 총 ${allCells.length}개 셀 발견\n`);

    // 교시 번호 현황 확인
    const periodCounts: Record<number, number> = {};
    allCells.forEach(cell => {
      periodCounts[cell.period] = (periodCounts[cell.period] || 0) + 1;
    });

    console.log('📋 현재 교시 번호 분포:');
    Object.entries(periodCounts).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([period, count]) => {
      console.log(`  ${period}교시: ${count}개`);
    });

    console.log('\n🔄 교시 번호를 +1 수정 중...\n');

    // 트랜잭션으로 모든 셀의 period를 +1
    const result = await prisma.$transaction(async (tx) => {
      // 각 셀을 개별적으로 업데이트 (unique 제약조건 때문)
      const updates = [];

      for (const cell of allCells) {
        const update = tx.timetableCell.update({
          where: { id: cell.id },
          data: { period: cell.period + 1 }
        });
        updates.push(update);
      }

      return await Promise.all(updates);
    });

    console.log(`✅ ${result.length}개 셀의 교시 번호를 수정했습니다.\n`);

    // 수정 후 확인
    const updatedCells = await prisma.timetableCell.findMany({
      where: {
        sessionId: session.id
      },
      orderBy: [
        { dayOfWeek: 'asc' },
        { period: 'asc' }
      ]
    });

    const updatedPeriodCounts: Record<number, number> = {};
    updatedCells.forEach(cell => {
      updatedPeriodCounts[cell.period] = (updatedPeriodCounts[cell.period] || 0) + 1;
    });

    console.log('📋 수정 후 교시 번호 분포:');
    Object.entries(updatedPeriodCounts).sort((a, b) => Number(a[0]) - Number(b[0])).forEach(([period, count]) => {
      console.log(`  ${period}교시: ${count}개`);
    });

    // 금요일 데이터 확인
    console.log('\n✅ 금요일 시간표 (수정 후):');
    console.log('─────────────────────────────────────');
    const fridayCells = updatedCells.filter(cell => cell.dayOfWeek === 'FRIDAY');
    fridayCells.forEach(cell => {
      console.log(`  ${cell.period}교시: ${cell.subject}`);
    });

    console.log('\n========================================');
    console.log('✅ 수정 완료');
    console.log('========================================\n');

  } catch (error) {
    console.error('❌ 에러 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

fixTimetablePeriodNumbers();
