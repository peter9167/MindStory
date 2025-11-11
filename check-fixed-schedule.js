// .env.local 파일 로드 (로컬 환경용)
require('dotenv').config({ path: '.env.local' });

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    // 1. "가나다" 세션 찾기
    const session = await prisma.timeManagementSession.findFirst({
      where: {
        sessionName: '가나다'
      },
      select: {
        id: true,
        sessionName: true,
        userId: true
      }
    });

    if (!session) {
      console.log('❌ "가나다" 세션을 찾을 수 없습니다.');
      return;
    }

    console.log('✅ 세션 정보:');
    console.log(JSON.stringify(session, null, 2));
    console.log('\n');

    // 2. 고정 시간표 설정 조회
    console.log('='.repeat(60));
    console.log('⏰ 고정 시간표 설정');
    console.log('='.repeat(60) + '\n');

    const fixedScheduleSettings = await prisma.fixedScheduleSettings.findMany({
      where: {
        sessionId: session.id
      },
      include: {
        timeSlots: {
          orderBy: {
            startDateTime: 'asc'
          }
        }
      }
    });

    console.log(`총 ${fixedScheduleSettings.length}개 고정 시간표 설정\n`);

    if (fixedScheduleSettings.length === 0) {
      console.log('❌ 고정 시간표 설정 데이터가 없습니다.');
    } else {
      fixedScheduleSettings.forEach((setting, index) => {
        console.log(`\n--- 고정 시간표 설정 #${index + 1} ---`);
        console.log(`ID: ${setting.id}`);
        console.log(`스케줄 이름: "${setting.name}" (길이: ${setting.name ? setting.name.length : 0})`);
        console.log(`시작일 (raw): ${JSON.stringify(setting.startDate)}`);
        console.log(`종료일 (raw): ${JSON.stringify(setting.endDate)}`);
        console.log(`생성일: ${setting.createdAt}`);
        console.log(`수정일: ${setting.updatedAt}`);
        console.log(`\n📍 타임 슬롯 (${setting.timeSlots.length}개):`);

        if (setting.timeSlots.length === 0) {
          console.log('  (타임 슬롯 없음)');
        } else {
          setting.timeSlots.slice(0, 3).forEach((slot, sIndex) => {
            console.log(`\n  슬롯 #${sIndex + 1}:`);
            console.log(`    활동: ${slot.activity}`);
            console.log(`    시작: ${slot.startDateTime}`);
            console.log(`    종료: ${slot.endDateTime}`);
            console.log(`    고정: ${slot.isFixed ? 'O' : 'X'}`);
            console.log(`    순공: ${slot.isNetStudy ? 'O' : 'X'}`);
            console.log(`    학습시간: ${slot.studyHours}분`);
          });
          if (setting.timeSlots.length > 3) {
            console.log(`\n  ... 외 ${setting.timeSlots.length - 3}개 슬롯`);
          }
        }
        console.log('\n');
      });
    }

  } catch (error) {
    console.error('❌ 오류 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
