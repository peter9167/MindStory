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

    // 세션 완료 상태 확인
    const sessionDetails = await prisma.timeManagementSession.findUnique({
      where: { id: session.id },
      select: {
        currentStep: true,
        isCompleted: true,
        timeManagementCompleted: true,
        projectPlanningCompleted: true,
        fixedScheduleCompleted: true,
        selfObservationCompleted: true,
        strategicSubjectsCompleted: true,
        learningRoadmapCompleted: true,
        monthlyPlanningCompleted: true
      }
    });

    console.log('📋 세션 완료 상태:');
    console.log(`현재 단계: ${sessionDetails.currentStep}`);
    console.log(`전체 완료: ${sessionDetails.isCompleted ? '✅' : '❌'}`);
    console.log(`\n섹션별 완료 상태:`);
    console.log(`  1. 시간관리 (개인 학습자의 공부 현황): ${sessionDetails.timeManagementCompleted ? '✅ 완료' : '❌ 미완료'}`);
    console.log(`  2. 프로젝트 계획: ${sessionDetails.projectPlanningCompleted ? '✅ 완료' : '❌ 미완료'}`);
    console.log(`  3. 고정 시간표: ${sessionDetails.fixedScheduleCompleted ? '✅ 완료' : '❌ 미완료'}`);
    console.log(`  4. 자기관찰: ${sessionDetails.selfObservationCompleted ? '✅ 완료' : '❌ 미완료'}`);
    console.log(`  5. 전략과목 선정: ${sessionDetails.strategicSubjectsCompleted ? '✅ 완료' : '❌ 미완료'}`);
    console.log(`  6. 학습로드맵: ${sessionDetails.learningRoadmapCompleted ? '✅ 완료' : '❌ 미완료'}`);
    console.log(`  7. 월간 계획: ${sessionDetails.monthlyPlanningCompleted ? '✅ 완료' : '❌ 미완료'}`);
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

    // 4. 프로젝트 계획 수립 조회
    console.log('\n' + '='.repeat(60));
    console.log('📋 프로젝트 계획 수립');
    console.log('='.repeat(60) + '\n');

    const projectPlans = await prisma.projectPlan.findMany({
      where: {
        sessionId: session.id
      },
      include: {
        projectGoals: {
          orderBy: {
            createdAt: 'asc'
          }
        },
        studyPlans: {
          orderBy: {
            createdAt: 'asc'
          }
        },
        otherPlans: {
          orderBy: {
            createdAt: 'asc'
          }
        }
      }
    });

    if (projectPlans.length === 0) {
      console.log('❌ 프로젝트 계획 데이터가 없습니다.\n');
    } else {
      projectPlans.forEach((plan, index) => {
        console.log(`\n=== 프로젝트 계획 #${index + 1} ===`);
        console.log(`ID: ${plan.id}`);
        console.log(`프로젝트명: ${plan.projectName}`);
        console.log(`전략: ${plan.strategy}`);
        console.log(`생성일: ${plan.createdAt}`);
        console.log(`수정일: ${plan.updatedAt}`);

        // 프로젝트 목표
        console.log(`\n📌 프로젝트 목표 (${plan.projectGoals.length}개):`);
        if (plan.projectGoals.length === 0) {
          console.log('  (목표 없음)');
        } else {
          plan.projectGoals.forEach((goal, gIndex) => {
            console.log(`\n  목표 #${gIndex + 1}:`);
            console.log(`    카테고리: ${goal.category}`);
            console.log(`    목표: ${goal.goal}`);
            console.log(`    확인됨: ${goal.confirmed ? 'O' : 'X'}`);
          });
        }

        // 학습 계획
        console.log(`\n📚 학습 계획 (${plan.studyPlans.length}개):`);
        if (plan.studyPlans.length === 0) {
          console.log('  (학습 계획 없음)');
        } else {
          plan.studyPlans.forEach((study, sIndex) => {
            console.log(`\n  학습 계획 #${sIndex + 1}:`);
            console.log(`    과목: ${study.subject}`);
            console.log(`    학습 내용: ${study.learningContent}`);
            console.log(`    목표: ${study.targetGoal}`);
            console.log(`    자료: ${study.resources}`);
            console.log(`    예상 시간: ${study.expectedHours ? study.expectedHours + '시간' : '(없음)'}`);
            console.log(`    연결된 목표 ID: ${study.projectGoalId || '(없음)'}`);
            console.log(`    확인됨: ${study.confirmed ? 'O' : 'X'}`);
          });
        }

        // 기타 계획
        console.log(`\n📝 기타 계획 (${plan.otherPlans.length}개):`);
        if (plan.otherPlans.length === 0) {
          console.log('  (기타 계획 없음)');
        } else {
          plan.otherPlans.forEach((other, oIndex) => {
            console.log(`\n  기타 계획 #${oIndex + 1}:`);
            console.log(`    내용: ${other.planContent}`);
            console.log(`    시작일: ${other.expectedPeriodStartDate || '(없음)'}`);
            console.log(`    종료일: ${other.expectedPeriodEndDate || '(없음)'}`);
            console.log(`    확인됨: ${other.confirmed ? 'O' : 'X'}`);
          });
        }
        console.log('\n');
      });
    }

    // 5. 고정 시간표 설정 조회
    console.log('\n' + '='.repeat(60));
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
        console.log(`스케줄 이름: ${setting.name || '(없음)'}`);
        console.log(`시작일: ${setting.startDate || '(없음)'}`);
        console.log(`종료일: ${setting.endDate || '(없음)'}`);
        console.log(`생성일: ${setting.createdAt}`);
        console.log(`수정일: ${setting.updatedAt}`);
        console.log(`\n📍 타임 슬롯 (${setting.timeSlots.length}개):`);

        if (setting.timeSlots.length === 0) {
          console.log('  (타임 슬롯 없음)');
        } else {
          setting.timeSlots.forEach((slot, sIndex) => {
            console.log(`\n  슬롯 #${sIndex + 1}:`);
            console.log(`    활동: ${slot.activity}`);
            console.log(`    시작: ${slot.startDateTime}`);
            console.log(`    종료: ${slot.endDateTime}`);
            console.log(`    고정: ${slot.isFixed ? 'O' : 'X'}`);
            console.log(`    순공: ${slot.isNetStudy ? 'O' : 'X'}`);
            console.log(`    학습시간: ${slot.studyHours}분`);
          });
        }
      });
    }

    // 6. 과목별 학습 현황 조회
    console.log('\n' + '='.repeat(60));
    console.log('📚 과목별 학습 현황');
    console.log('='.repeat(60) + '\n');

    const studySubjects = await prisma.studySubject.findMany({
      where: {
        sessionId: session.id
      },
      orderBy: {
        createdAt: 'asc'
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
        console.log(`주당 학습 시간: ${subject.weeklyHours ? subject.weeklyHours + '분' : '(없음)'}`);
        console.log(`학습 기간: ${subject.learningPeriod || '(없음)'}`);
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
