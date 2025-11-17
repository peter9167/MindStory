import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyStudySubjectFields() {
  try {
    console.log('\n========================================');
    console.log('📋 과목별 학습 현황 필드 상세 확인');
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

    // 과목별 학습 현황 조회
    const studySubjects = await prisma.studySubject.findMany({
      where: {
        sessionId: session.id
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    if (studySubjects.length === 0) {
      console.log('❌ 과목별 학습 현황 데이터가 없습니다.\n');
      return;
    }

    console.log(`📊 총 ${studySubjects.length}개 과목 발견\n`);
    console.log('─────────────────────────────────────\n');

    studySubjects.forEach((subject, index) => {
      console.log(`[과목 ${index + 1}]`);
      console.log('─────────────────────────────────────');
      console.log(`ID: ${subject.id}`);
      console.log(`과목명: "${subject.subject}" ${subject.subject ? '✅' : '❌ (비어있음)'}`);
      console.log(`교재명: "${subject.textbookName}" ${subject.textbookName ? '✅' : '❌'}`);
      console.log(`출판사: "${subject.publisher || ''}" ${subject.publisher ? '✅' : '❌ (NULL)'}`);
      console.log(`학습 목적: "${subject.purpose}" ${subject.purpose ? '✅' : '❌'}`);
      console.log(`우선순위: ${subject.priority || 'NULL'} ${subject.priority ? '✅' : '❌ (NULL)'}`);

      console.log('\n📌 요청하신 필드:');
      console.log(`  🕐 주간 평균시간 (weeklyHours): ${subject.weeklyHours !== null ? subject.weeklyHours + '시간 ✅' : 'NULL ❌'}`);
      console.log(`  👤 역할 수행 (rolePerformance): "${subject.rolePerformance || ''}" ${subject.rolePerformance ? '✅' : 'NULL ❌'}`);
      console.log(`  📅 학습기간 (learningPeriod): "${subject.learningPeriod || ''}" ${subject.learningPeriod ? '✅' : 'NULL ❌'}`);

      console.log(`\n생성: ${subject.createdAt.toISOString()}`);
      console.log(`수정: ${subject.updatedAt.toISOString()}`);
      console.log('');
    });

    console.log('========================================');
    console.log('✅ 필드 확인 완료');
    console.log('========================================\n');

    // 요약
    console.log('📊 요약');
    console.log('─────────────────────────────────────');
    const withWeeklyHours = studySubjects.filter(s => s.weeklyHours !== null).length;
    const withRolePerformance = studySubjects.filter(s => s.rolePerformance !== null && s.rolePerformance !== '').length;
    const withLearningPeriod = studySubjects.filter(s => s.learningPeriod !== null && s.learningPeriod !== '').length;

    console.log(`총 과목 수: ${studySubjects.length}개`);
    console.log(`주간 평균시간 입력된 과목: ${withWeeklyHours}개 / ${studySubjects.length}개`);
    console.log(`역할 수행 입력된 과목: ${withRolePerformance}개 / ${studySubjects.length}개`);
    console.log(`학습기간 입력된 과목: ${withLearningPeriod}개 / ${studySubjects.length}개\n`);

  } catch (error) {
    console.error('❌ 에러 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyStudySubjectFields();
