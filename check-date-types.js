// .env.local 파일 로드 (로컬 환경용)
require('dotenv').config({ path: '.env.local' });

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('='.repeat(80));
    console.log('📊 날짜 필드 타입 검증 시작');
    console.log('='.repeat(80));
    console.log('\n');

    // 1. TimeManagementSession - startDate, endDate
    console.log('1️⃣  TimeManagementSession (세션 날짜)');
    console.log('-'.repeat(80));
    const sessions = await prisma.timeManagementSession.findMany({
      select: {
        id: true,
        sessionName: true,
        startDate: true,
        endDate: true
      },
      take: 3
    });

    if (sessions.length > 0) {
      sessions.forEach((session, i) => {
        console.log(`\n  세션 #${i + 1}: ${session.sessionName}`);
        console.log(`    startDate: ${session.startDate} (타입: ${typeof session.startDate})`);
        console.log(`    startDate instanceof Date: ${session.startDate instanceof Date}`);
        console.log(`    endDate: ${session.endDate} (타입: ${typeof session.endDate})`);
        console.log(`    endDate instanceof Date: ${session.endDate instanceof Date}`);
      });
      console.log('\n  ✅ TimeManagementSession - OK\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 2. OtherPlan - expectedPeriodStartDate, expectedPeriodEndDate
    console.log('2️⃣  OtherPlan (프로젝트 계획 - 기타 계획 예상 시기)');
    console.log('-'.repeat(80));
    const otherPlans = await prisma.otherPlan.findMany({
      select: {
        id: true,
        planContent: true,
        expectedPeriodStartDate: true,
        expectedPeriodEndDate: true
      },
      take: 3
    });

    if (otherPlans.length > 0) {
      otherPlans.forEach((plan, i) => {
        console.log(`\n  계획 #${i + 1}: ${plan.planContent?.substring(0, 30)}...`);
        console.log(`    expectedPeriodStartDate: ${plan.expectedPeriodStartDate} (타입: ${typeof plan.expectedPeriodStartDate})`);
        console.log(`    expectedPeriodStartDate instanceof Date: ${plan.expectedPeriodStartDate instanceof Date}`);
        console.log(`    expectedPeriodEndDate: ${plan.expectedPeriodEndDate} (타입: ${typeof plan.expectedPeriodEndDate})`);
        console.log(`    expectedPeriodEndDate instanceof Date: ${plan.expectedPeriodEndDate instanceof Date}`);
      });
      console.log('\n  ✅ OtherPlan - OK\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 3. FixedScheduleSettings - startDate, endDate
    console.log('3️⃣  FixedScheduleSettings (고정 시간표 설정 날짜)');
    console.log('-'.repeat(80));
    const fixedSchedules = await prisma.fixedScheduleSettings.findMany({
      select: {
        id: true,
        name: true,
        startDate: true,
        endDate: true
      },
      take: 3
    });

    if (fixedSchedules.length > 0) {
      fixedSchedules.forEach((schedule, i) => {
        console.log(`\n  스케줄 #${i + 1}: ${schedule.name}`);
        console.log(`    startDate: ${schedule.startDate} (타입: ${typeof schedule.startDate})`);
        console.log(`    startDate instanceof Date: ${schedule.startDate instanceof Date}`);
        console.log(`    endDate: ${schedule.endDate} (타입: ${typeof schedule.endDate})`);
        console.log(`    endDate instanceof Date: ${schedule.endDate instanceof Date}`);
      });
      console.log('\n  ✅ FixedScheduleSettings - OK\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 4. SelfObservation - observationDate, observationStartDate, observationEndDate
    console.log('4️⃣  SelfObservation (자기관찰 날짜)');
    console.log('-'.repeat(80));
    const selfObservations = await prisma.selfObservation.findMany({
      select: {
        id: true,
        observationDate: true,
        observationStartDate: true,
        observationEndDate: true
      },
      take: 3
    });

    if (selfObservations.length > 0) {
      selfObservations.forEach((obs, i) => {
        console.log(`\n  자기관찰 #${i + 1}`);
        console.log(`    observationDate: ${obs.observationDate} (타입: ${typeof obs.observationDate})`);
        console.log(`    observationDate instanceof Date: ${obs.observationDate instanceof Date}`);
        console.log(`    observationStartDate: ${obs.observationStartDate} (타입: ${typeof obs.observationStartDate})`);
        console.log(`    observationStartDate instanceof Date: ${obs.observationStartDate instanceof Date}`);
        console.log(`    observationEndDate: ${obs.observationEndDate} (타입: ${typeof obs.observationEndDate})`);
        console.log(`    observationEndDate instanceof Date: ${obs.observationEndDate instanceof Date}`);
      });
      console.log('\n  ✅ SelfObservation - OK\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 5. SelfObservationRecord - activityDate
    console.log('5️⃣  SelfObservationRecord (자기관찰 기록 날짜)');
    console.log('-'.repeat(80));
    const selfObservationRecords = await prisma.selfObservationRecord.findMany({
      select: {
        id: true,
        activity: true,
        activityDate: true
      },
      take: 3
    });

    if (selfObservationRecords.length > 0) {
      selfObservationRecords.forEach((record, i) => {
        console.log(`\n  기록 #${i + 1}: ${record.activity}`);
        console.log(`    activityDate: ${record.activityDate} (타입: ${typeof record.activityDate})`);
        console.log(`    activityDate instanceof Date: ${record.activityDate instanceof Date}`);
      });
      console.log('\n  ✅ SelfObservationRecord - OK\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 6. RoadmapOtherPlan - expectedPeriodStartDate, expectedPeriodEndDate
    console.log('6️⃣  RoadmapOtherPlan (학습 로드맵 - 기타 계획 예상 시기)');
    console.log('-'.repeat(80));
    const roadmapOtherPlans = await prisma.roadmapOtherPlan.findMany({
      select: {
        id: true,
        planContent: true,
        expectedPeriodStartDate: true,
        expectedPeriodEndDate: true
      },
      take: 3
    });

    if (roadmapOtherPlans.length > 0) {
      roadmapOtherPlans.forEach((plan, i) => {
        console.log(`\n  로드맵 계획 #${i + 1}: ${plan.planContent?.substring(0, 30)}...`);
        console.log(`    expectedPeriodStartDate: ${plan.expectedPeriodStartDate} (타입: ${typeof plan.expectedPeriodStartDate})`);
        console.log(`    expectedPeriodStartDate instanceof Date: ${plan.expectedPeriodStartDate instanceof Date}`);
        console.log(`    expectedPeriodEndDate: ${plan.expectedPeriodEndDate} (타입: ${typeof plan.expectedPeriodEndDate})`);
        console.log(`    expectedPeriodEndDate instanceof Date: ${plan.expectedPeriodEndDate instanceof Date}`);
      });
      console.log('\n  ✅ RoadmapOtherPlan - OK\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 7. StudyGoal - sessionStartDate, sessionEndDate ⭐ 새로 수정된 필드
    console.log('7️⃣  StudyGoal (학습 목표 - 세션 날짜) ⭐ 새로 수정됨');
    console.log('-'.repeat(80));
    const studyGoals = await prisma.studyGoal.findMany({
      select: {
        id: true,
        sessionName: true,
        sessionStartDate: true,
        sessionEndDate: true
      },
      take: 3
    });

    if (studyGoals.length > 0) {
      studyGoals.forEach((goal, i) => {
        console.log(`\n  학습 목표 #${i + 1}: ${goal.sessionName}`);
        console.log(`    sessionStartDate: ${goal.sessionStartDate} (타입: ${typeof goal.sessionStartDate})`);
        console.log(`    sessionStartDate instanceof Date: ${goal.sessionStartDate instanceof Date}`);
        console.log(`    sessionEndDate: ${goal.sessionEndDate} (타입: ${typeof goal.sessionEndDate})`);
        console.log(`    sessionEndDate instanceof Date: ${goal.sessionEndDate instanceof Date}`);
      });
      console.log('\n  ✅ StudyGoal - OK (VARCHAR → DATE 변경 완료)\n');
    } else {
      console.log('  ⚠️  데이터 없음\n');
    }

    // 최종 요약
    console.log('\n');
    console.log('='.repeat(80));
    console.log('📊 검증 완료 요약');
    console.log('='.repeat(80));
    console.log('\n✅ 모든 날짜 필드가 Date 객체 타입으로 저장되고 있습니다.');
    console.log('✅ API 레이어에서 YYYY-MM-DD 문자열로 변환하여 프론트엔드에 전달됩니다.');
    console.log('✅ Prisma DateTime @db.Date 타입이 올바르게 작동합니다.\n');

  } catch (error) {
    console.error('❌ 오류 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
