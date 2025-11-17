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

    console.log('\n🔄 2단계로 교시 번호 수정 중...\n');

    // 2단계 수정 (unique 제약조건 회피)
    await prisma.$transaction(async (tx) => {
      console.log('  단계 1: 모든 교시에 +100...');

      // 1단계: 모든 period에 +100 (충돌 방지)
      for (const cell of allCells) {
        await tx.timetableCell.update({
          where: { id: cell.id },
          data: { period: cell.period + 100 }
        });
      }

      console.log('  단계 2: 모든 교시에 -99 (최종값: 원래값 + 1)...');

      // 2단계: +100된 셀들을 다시 조회해서 -99 적용
      const tempCells = await tx.timetableCell.findMany({
        where: { sessionId: session.id }
      });

      for (const cell of tempCells) {
        await tx.timetableCell.update({
          where: { id: cell.id },
          data: { period: cell.period - 99 } // 100~106 → 1~7
        });
      }
    });

    console.log(`\n✅ ${allCells.length}개 셀의 교시 번호를 수정했습니다.\n`);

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

    // 요일별 확인
    console.log('\n📅 요일별 시간표 (수정 후):');
    console.log('─────────────────────────────────────');

    const dayNames: Record<string, string> = {
      'MONDAY': '월요일',
      'TUESDAY': '화요일',
      'WEDNESDAY': '수요일',
      'THURSDAY': '목요일',
      'FRIDAY': '금요일',
      'SATURDAY': '토요일',
      'SUNDAY': '일요일'
    };

    const dayOrder = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

    dayOrder.forEach(day => {
      const dayCells = updatedCells.filter(cell => cell.dayOfWeek === day);
      if (dayCells.length > 0) {
        console.log(`\n${dayNames[day]}:`);
        dayCells.forEach(cell => {
          console.log(`  ${cell.period}교시: ${cell.subject || '(공강)'}`);
        });
      }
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
