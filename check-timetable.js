// .env.kakaoupdate616 파일 로드
require('dotenv').config({ path: '.env.kakaoupdate616' });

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

    // 2. 해당 세션의 학교 시간표 조회
    const timetables = await prisma.schoolTimetable.findMany({
      where: {
        sessionId: session.id
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`\n📊 학교 시간표 개수: ${timetables.length}개\n`);

    if (timetables.length === 0) {
      console.log('❌ 학교 시간표 데이터가 없습니다.');
      return;
    }

    // 3. 각 시간표 출력
    timetables.forEach((timetable, index) => {
      console.log(`\n=== 시간표 #${index + 1} ===`);
      console.log(`ID: ${timetable.id}`);
      console.log(`Session ID: ${timetable.sessionId}`);
      console.log(`User ID: ${timetable.userId}`);
      console.log(`교시 수: ${timetable.periodsPerDay}`);
      console.log(`활성화: ${timetable.isActive}`);
      console.log(`생성일: ${timetable.createdAt}`);
      console.log(`수정일: ${timetable.updatedAt}`);
      console.log('\n📅 시간표 데이터 (schedule):');
      console.log(JSON.stringify(timetable.schedule, null, 2));
      console.log('\n');
    });

    // 4. 과목별 학습 현황 조회
    console.log('\n' + '='.repeat(60));
    console.log('📚 과목별 학습 현황');
    console.log('='.repeat(60) + '\n');

    const studySubjects = await prisma.studySubject.findMany({
      where: {
        sessionId: session.id
      },
      orderBy: {
        sortOrder: 'asc'
      }
    });

    console.log(`총 ${studySubjects.length}개 과목\n`);

    if (studySubjects.length === 0) {
      console.log('❌ 과목별 학습 현황 데이터가 없습니다.');
    } else {
      studySubjects.forEach((subject, index) => {
        console.log(`\n--- 과목 #${index + 1} ---`);
        console.log(`과목명: ${subject.subject}`);
        console.log(`교재명: ${subject.textbookName || '(없음)'}`);
        console.log(`출판사: ${subject.publisher || '(없음)'}`);
        console.log(`목적: ${subject.purpose || '(없음)'}`);
        console.log(`우선순위: ${subject.priority || '(없음)'}`);
        console.log(`역할수행: ${subject.rolePerformance || '(없음)'}`);
        console.log(`주당 학습 시간: ${subject.weeklyHours ? subject.weeklyHours + '시간' : '(없음)'}`);
        console.log(`학습 기간: ${subject.learningPeriod || '(없음)'}`);
        console.log(`정렬 순서: ${subject.sortOrder}`);
        console.log(`생성일: ${subject.createdAt}`);
        console.log(`수정일: ${subject.updatedAt}`);
      });
    }

  } catch (error) {
    console.error('❌ 오류 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
