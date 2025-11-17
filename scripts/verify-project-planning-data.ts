/**
 * 프로젝트 계획 수립 데이터베이스 검증 스크립트
 *
 * 사용법:
 * ```bash
 * npx tsx scripts/verify-project-planning-data.ts <sessionId>
 * ```
 *
 * 검증 항목:
 * 1. 데이터가 DB에 저장되어 있는지 확인
 * 2. UUID 형식 검증
 * 3. Upsert 패턴 동작 확인
 * 4. 날짜 형식 확인 (YYYY-MM-DD)
 */

import { PrismaClient } from '@prisma/client';
import { validate as uuidValidate } from 'uuid';

const prisma = new PrismaClient();

interface VerificationResult {
  success: boolean;
  message: string;
  details?: any;
}

// 색상 출력 헬퍼
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message: string, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message: string) {
  log(`✅ ${message}`, colors.green);
}

function logError(message: string) {
  log(`❌ ${message}`, colors.red);
}

function logWarning(message: string) {
  log(`⚠️  ${message}`, colors.yellow);
}

function logInfo(message: string) {
  log(`ℹ️  ${message}`, colors.cyan);
}

function logSection(title: string) {
  log(`\n${'='.repeat(60)}`, colors.bright);
  log(`  ${title}`, colors.bright);
  log(`${'='.repeat(60)}`, colors.bright);
}

// UUID 검증
function verifyUUID(id: string, label: string): VerificationResult {
  if (!uuidValidate(id)) {
    return {
      success: false,
      message: `${label}: 유효하지 않은 UUID 형식 (${id})`,
    };
  }

  if (id.startsWith('temp-')) {
    return {
      success: false,
      message: `${label}: 임시 ID(temp-) 사용 금지 (${id})`,
    };
  }

  return {
    success: true,
    message: `${label}: UUID 검증 통과`,
    details: { id },
  };
}

// 날짜 형식 검증 (YYYY-MM-DD)
function verifyDateString(date: Date | null, label: string): VerificationResult {
  if (!date) {
    return {
      success: true,
      message: `${label}: NULL (선택 필드)`,
    };
  }

  // Date 객체를 YYYY-MM-DD 형식으로 변환
  const dateStr = date.toISOString().split('T')[0];
  const regex = /^\d{4}-\d{2}-\d{2}$/;

  if (!regex.test(dateStr)) {
    return {
      success: false,
      message: `${label}: 잘못된 날짜 형식 (${dateStr})`,
    };
  }

  return {
    success: true,
    message: `${label}: ${dateStr}`,
    details: { date: dateStr },
  };
}

// 1. 프로젝트 기본 정보 검증
async function verifyProjectBasicInfo(sessionId: string) {
  logSection('1. 프로젝트 기본 정보 (ProjectBasicInfo)');

  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId },
    include: {
      projectPlans: true,
    },
  });

  if (!session) {
    logError('세션을 찾을 수 없습니다');
    return false;
  }

  if (!session.projectPlans || session.projectPlans.length === 0) {
    logWarning('프로젝트 기본 정보가 없습니다');
    return true; // 선택 필드이므로 경고만
  }

  const plan = session.projectPlans[0];

  // UUID 검증
  const uuidResult = verifyUUID(plan.id, 'ProjectPlan ID');
  if (!uuidResult.success) {
    logError(uuidResult.message);
    return false;
  }
  logSuccess(uuidResult.message);

  // 데이터 확인
  logInfo(`프로젝트명: ${plan.projectName || '(비어있음)'}`);
  logInfo(`전략: ${plan.strategy || '(비어있음)'}`);

  // 필수 필드 검증
  if (!plan.projectName?.trim()) {
    logWarning('프로젝트명이 비어있습니다 (완료 불가)');
  }

  if (!plan.strategy?.trim()) {
    logWarning('전략이 비어있습니다 (완료 불가)');
  }

  return true;
}

// 2. 프로젝트 목표 검증
async function verifyProjectGoals(sessionId: string) {
  logSection('2. 프로젝트 목표 (ProjectGoal)');

  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId },
    include: {
      projectPlans: {
        include: {
          projectGoals: {
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  });

  if (!session?.projectPlans || session.projectPlans.length === 0) {
    logError('ProjectPlan을 찾을 수 없습니다');
    return false;
  }

  const goals = session.projectPlans[0].projectGoals;

  if (goals.length === 0) {
    logWarning('프로젝트 목표가 없습니다 (완료 불가)');
    return true;
  }

  logInfo(`총 ${goals.length}개의 목표 발견`);

  let allValid = true;

  goals.forEach((goal, index) => {
    log(`\n  [목표 ${index + 1}]`, colors.bright);

    // UUID 검증
    const uuidResult = verifyUUID(goal.id, '  UUID');
    if (!uuidResult.success) {
      logError(`  ${uuidResult.message}`);
      allValid = false;
    } else {
      logSuccess(`  ${uuidResult.message}`);
    }

    // 데이터 확인
    logInfo(`  카테고리: ${goal.category || '(비어있음)'}`);
    logInfo(`  목표: ${goal.goal || '(비어있음)'}`);
    logInfo(`  확인 여부: ${goal.confirmed ? '✅ 확인됨' : '⏳ 미확인'}`);

    // 필수 필드 검증
    if (!goal.category?.trim()) {
      logWarning(`  ${index + 1}번째 목표: 카테고리가 비어있습니다`);
    }

    if (!goal.goal?.trim()) {
      logWarning(`  ${index + 1}번째 목표: 목표가 비어있습니다`);
    }
  });

  return allValid;
}

// 3. 학습 계획 검증
async function verifyStudyPlans(sessionId: string) {
  logSection('3. 학습 계획 (StudyPlan)');

  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId },
    include: {
      projectPlans: {
        include: {
          studyPlans: {
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  });

  if (!session?.projectPlans || session.projectPlans.length === 0) {
    logError('ProjectPlan을 찾을 수 없습니다');
    return false;
  }

  const plans = session.projectPlans[0].studyPlans;

  if (plans.length === 0) {
    logWarning('학습 계획이 없습니다 (완료 불가)');
    return true;
  }

  logInfo(`총 ${plans.length}개의 학습 계획 발견`);

  let allValid = true;

  plans.forEach((plan, index) => {
    log(`\n  [계획 ${index + 1}]`, colors.bright);

    // UUID 검증
    const uuidResult = verifyUUID(plan.id, '  UUID');
    if (!uuidResult.success) {
      logError(`  ${uuidResult.message}`);
      allValid = false;
    } else {
      logSuccess(`  ${uuidResult.message}`);
    }

    // 데이터 확인
    logInfo(`  과목: ${plan.subject || '(비어있음)'}`);
    logInfo(`  학습 내용: ${plan.learningContent || '(비어있음)'}`);
    logInfo(`  도달 목표: ${plan.targetGoal || '(비어있음)'}`);
    logInfo(`  활용 자원: ${plan.resources || '(비어있음)'}`);
    logInfo(`  예상 시간: ${plan.expectedHours ?? '(비어있음)'}시간`);
    logInfo(`  확인 여부: ${plan.confirmed ? '✅ 확인됨' : '⏳ 미확인'}`);

    // 필수 필드 검증
    const missingFields = [];
    if (!plan.subject?.trim()) missingFields.push('과목');
    if (!plan.learningContent?.trim()) missingFields.push('학습 내용');
    if (!plan.targetGoal?.trim()) missingFields.push('도달 목표');
    if (!plan.resources?.trim()) missingFields.push('활용 자원');
    if (plan.expectedHours === null) missingFields.push('예상 시간');

    if (missingFields.length > 0) {
      logWarning(`  ${index + 1}번째 계획: ${missingFields.join(', ')}이 비어있습니다`);
    }
  });

  return allValid;
}

// 4. 그 밖의 계획 검증
async function verifyOtherPlans(sessionId: string) {
  logSection('4. 그 밖의 계획 (OtherPlan)');

  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId },
    include: {
      projectPlans: {
        include: {
          otherPlans: {
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  });

  if (!session?.projectPlans || session.projectPlans.length === 0) {
    logError('ProjectPlan을 찾을 수 없습니다');
    return false;
  }

  const plans = session.projectPlans[0].otherPlans;

  if (plans.length === 0) {
    logInfo('그 밖의 계획이 없습니다 (선택 필드)');
    return true;
  }

  logInfo(`총 ${plans.length}개의 기타 계획 발견`);

  let allValid = true;

  plans.forEach((plan, index) => {
    log(`\n  [계획 ${index + 1}]`, colors.bright);

    // UUID 검증
    const uuidResult = verifyUUID(plan.id, '  UUID');
    if (!uuidResult.success) {
      logError(`  ${uuidResult.message}`);
      allValid = false;
    } else {
      logSuccess(`  ${uuidResult.message}`);
    }

    // 데이터 확인
    logInfo(`  계획 내용: ${plan.planContent || '(비어있음)'}`);

    // 날짜 검증
    const startDateResult = verifyDateString(plan.expectedPeriodStartDate, '  시작일');
    const endDateResult = verifyDateString(plan.expectedPeriodEndDate, '  종료일');

    if (!startDateResult.success || !endDateResult.success) {
      logError(`  ${index + 1}번째 계획: 날짜 형식 오류`);
      allValid = false;
    } else {
      logSuccess(`  ${startDateResult.message}`);
      logSuccess(`  ${endDateResult.message}`);
    }

    logInfo(`  확인 여부: ${plan.confirmed ? '✅ 확인됨' : '⏳ 미확인'}`);

    // 날짜 범위 검증
    if (plan.expectedPeriodStartDate && plan.expectedPeriodEndDate) {
      const start = plan.expectedPeriodStartDate.toISOString().split('T')[0];
      const end = plan.expectedPeriodEndDate.toISOString().split('T')[0];

      if (start > end) {
        logWarning(`  ${index + 1}번째 계획: 시작일이 종료일보다 늦습니다 (${start} > ${end})`);
      }
    }

    // 필수 필드 검증
    if (!plan.planContent?.trim()) {
      logWarning(`  ${index + 1}번째 계획: 내용이 비어있습니다`);
    }
  });

  return allValid;
}

// 5. Upsert 패턴 검증 (중복 ID 확인)
async function verifyUpsertPattern(sessionId: string) {
  logSection('5. Upsert 패턴 검증 (중복 ID 확인)');

  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId },
    include: {
      projectPlans: {
        include: {
          projectGoals: true,
          studyPlans: true,
          otherPlans: true,
        },
      },
    },
  });

  if (!session?.projectPlans || session.projectPlans.length === 0) {
    logError('ProjectPlan을 찾을 수 없습니다');
    return false;
  }

  // 모든 ID 수집
  const allIds = [
    ...session.projectPlans[0].projectGoals.map(g => g.id),
    ...session.projectPlans[0].studyPlans.map(p => p.id),
    ...session.projectPlans[0].otherPlans.map(p => p.id),
  ];

  // 중복 ID 확인
  const uniqueIds = new Set(allIds);

  if (allIds.length !== uniqueIds.size) {
    logError(`중복 ID 발견! (전체: ${allIds.length}, 고유: ${uniqueIds.size})`);

    // 중복 ID 찾기
    const duplicates = allIds.filter((id, index) => allIds.indexOf(id) !== index);
    logError(`중복된 ID: ${duplicates.join(', ')}`);

    return false;
  }

  logSuccess(`모든 ID가 고유함 (총 ${allIds.length}개)`);
  return true;
}

// 6. 완료 상태 확인
async function verifyCompletionStatus(sessionId: string) {
  logSection('6. 완료 상태 확인');

  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId },
  });

  if (!session) {
    logError('세션을 찾을 수 없습니다');
    return false;
  }

  logInfo(`프로젝트 계획 수립 완료 여부: ${session.projectPlanningCompleted ? '✅ 완료' : '⏳ 미완료'}`);
  logInfo(`현재 단계: ${session.currentStep}/7`);

  return true;
}

// 메인 함수
async function main() {
  const sessionId = process.argv[2];

  if (!sessionId) {
    logError('사용법: npx tsx scripts/verify-project-planning-data.ts <sessionId>');
    process.exit(1);
  }

  log('\n' + '='.repeat(60), colors.bright);
  log('  프로젝트 계획 수립 데이터 검증 스크립트', colors.bright);
  log('='.repeat(60) + '\n', colors.bright);

  logInfo(`세션 ID: ${sessionId}`);

  try {
    // 세션 존재 확인
    const session = await prisma.timeManagementSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      logError(`세션을 찾을 수 없습니다: ${sessionId}`);
      process.exit(1);
    }

    logSuccess(`세션 발견: ${session.sessionName}`);

    // 검증 실행
    const results = await Promise.all([
      verifyProjectBasicInfo(sessionId),
      verifyProjectGoals(sessionId),
      verifyStudyPlans(sessionId),
      verifyOtherPlans(sessionId),
      verifyUpsertPattern(sessionId),
      verifyCompletionStatus(sessionId),
    ]);

    // 결과 요약
    logSection('검증 결과 요약');

    const allPassed = results.every(r => r === true);

    if (allPassed) {
      logSuccess('모든 검증 통과!');
    } else {
      logWarning('일부 검증 실패. 위 로그를 확인하세요.');
    }

    log('');
  } catch (error) {
    logError(`오류 발생: ${error}`);
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
