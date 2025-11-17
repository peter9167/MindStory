import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyFridayTimetable() {
  try {
    console.log('\n========================================');
    console.log('📋 금요일 시간표 데이터 상세 확인');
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

    // 금요일 시간표 셀만 조회
    const fridayCells = await prisma.timetableCell.findMany({
      where: {
        sessionId: session.id,
        dayOfWeek: 'FRIDAY'
      },
      orderBy: {
        period: 'asc'
      }
    });

    console.log('🔍 금요일 (FRIDAY) 시간표 셀 조회 결과');
    console.log('─────────────────────────────────────');

    if (fridayCells.length === 0) {
      console.log('❌ 금요일 데이터가 없습니다.\n');
    } else {
      console.log(`✅ 총 ${fridayCells.length}개의 금요일 셀 발견\n`);

      fridayCells.forEach((cell, index) => {
        console.log(`[셀 ${index + 1}]`);
        console.log(`  ID: ${cell.id}`);
        console.log(`  요일: ${cell.dayOfWeek}`);
        console.log(`  교시: ${cell.period}교시`);
        console.log(`  과목: "${cell.subject}"`);
        console.log(`  생성: ${cell.createdAt.toISOString()}`);
        console.log(`  수정: ${cell.updatedAt.toISOString()}`);
        console.log('');
      });
    }

    // 전체 시간표 셀 요일별 개수 확인
    console.log('\n📊 전체 시간표 요일별 셀 개수');
    console.log('─────────────────────────────────────');

    const allCells = await prisma.timetableCell.findMany({
      where: {
        sessionId: session.id
      }
    });

    const dayCount: Record<string, number> = {};
    allCells.forEach(cell => {
      dayCount[cell.dayOfWeek] = (dayCount[cell.dayOfWeek] || 0) + 1;
    });

    const dayNames: Record<string, string> = {
      'MONDAY': '월요일',
      'TUESDAY': '화요일',
      'WEDNESDAY': '수요일',
      'THURSDAY': '목요일',
      'FRIDAY': '금요일',
      'SATURDAY': '토요일',
      'SUNDAY': '일요일'
    };

    Object.entries(dayCount).forEach(([day, count]) => {
      console.log(`${dayNames[day]}: ${count}개`);
    });

    console.log(`\n전체 셀 개수: ${allCells.length}개`);

    console.log('\n========================================');
    console.log('✅ 확인 완료');
    console.log('========================================\n');

  } catch (error) {
    console.error('❌ 에러 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyFridayTimetable();
