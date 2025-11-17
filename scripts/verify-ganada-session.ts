import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyGanadaSession() {
  try {
    console.log('\n========================================');
    console.log('📋 "가나다" 세션 데이터 확인');
    console.log('========================================\n');

    // 1. "가나다" 세션 찾기
    const session = await prisma.timeManagementSession.findFirst({
      where: {
        sessionName: '가나다'
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!session) {
      console.log('❌ "가나다" 세션을 찾을 수 없습니다.\n');
      return;
    }

    // 세션 정보 출력
    console.log('✅ 세션 정보');
    console.log('─────────────────────────────────────');
    console.log(`세션 ID: ${session.id}`);
    console.log(`세션명: ${session.sessionName}`);
    console.log(`목표/설명: ${session.description || '(없음)'}`);
    console.log(`시작일: ${session.startDate ? session.startDate.toISOString().split('T')[0] : '(미설정)'}`);
    console.log(`종료일: ${session.endDate ? session.endDate.toISOString().split('T')[0] : '(미설정)'}`);
    console.log(`현재 단계: ${session.currentStep}`);
    console.log(`전체 완료: ${session.isCompleted ? '✅' : '❌'}`);
    console.log(`\n섹션별 완료 상태:`);
    console.log(`  - 시간관리: ${session.timeManagementCompleted ? '✅' : '❌'}`);
    console.log(`  - 프로젝트 계획: ${session.projectPlanningCompleted ? '✅' : '❌'}`);
    console.log(`  - 고정 시간표: ${session.fixedScheduleCompleted ? '✅' : '❌'}`);
    console.log(`  - 자기관찰: ${session.selfObservationCompleted ? '✅' : '❌'}`);
    console.log(`  - 전략과목: ${session.strategicSubjectsCompleted ? '✅' : '❌'}`);
    console.log(`  - 학습 로드맵: ${session.learningRoadmapCompleted ? '✅' : '❌'}`);
    console.log(`  - 월간 계획: ${session.monthlyPlanningCompleted ? '✅' : '❌'}`);
    console.log(`\n사용자: ${session.user.name} (${session.user.email})`);
    console.log(`생성일: ${session.createdAt.toISOString()}`);
    console.log(`수정일: ${session.updatedAt.toISOString()}`);

    // 2. 과목별 학습 현황 조회
    console.log('\n\n✅ 과목별 학습 현황 (StudySubject)');
    console.log('─────────────────────────────────────');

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
    } else {
      console.log(`📊 총 ${studySubjects.length}개 과목 발견\n`);
      studySubjects.forEach((subject, index) => {
        console.log(`[${index + 1}] ${subject.subject}`);
        console.log(`    교재명: ${subject.textbookName}`);
        console.log(`    출판사: ${subject.publisher || '(없음)'}`);
        console.log(`    학습 목적: ${subject.purpose}`);
        console.log(`    우선순위: ${subject.priority || '(없음)'}`);
        console.log(`    역할/수행도: ${subject.rolePerformance || '(없음)'}`);
        console.log(`    주당 학습 시간: ${subject.weeklyHours ? subject.weeklyHours + '시간' : '(없음)'}`);
        console.log(`    학습 기간: ${subject.learningPeriod || '(없음)'}`);
        console.log(`    생성: ${subject.createdAt.toISOString()}`);
        console.log(`    수정: ${subject.updatedAt.toISOString()}`);
        console.log('');
      });
    }

    // 3. 학교 시간표 조회
    console.log('\n✅ 학교 시간표 (SchoolTimetable & TimetableCell)');
    console.log('─────────────────────────────────────');

    const timetable = await prisma.schoolTimetable.findFirst({
      where: {
        sessionId: session.id,
        isActive: true
      },
      include: {
        cells: {
          orderBy: [
            { dayOfWeek: 'asc' },
            { period: 'asc' }
          ]
        }
      }
    });

    if (!timetable) {
      console.log('❌ 학교 시간표 데이터가 없습니다.\n');
    } else {
      console.log(`시간표 ID: ${timetable.id}`);
      console.log(`교시 수: ${timetable.periodsPerDay}교시`);
      console.log(`활성화: ${timetable.isActive ? '✅' : '❌'}`);
      console.log(`생성: ${timetable.createdAt.toISOString()}`);
      console.log(`수정: ${timetable.updatedAt.toISOString()}`);
      console.log(`\n📊 총 ${timetable.cells.length}개 셀 발견\n`);

      if (timetable.cells.length === 0) {
        console.log('❌ 시간표 셀 데이터가 없습니다.\n');
      } else {
        // 요일별로 그룹화
        const dayOrder = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
        const dayNames: Record<string, string> = {
          'MONDAY': '월요일',
          'TUESDAY': '화요일',
          'WEDNESDAY': '수요일',
          'THURSDAY': '목요일',
          'FRIDAY': '금요일',
          'SATURDAY': '토요일',
          'SUNDAY': '일요일'
        };

        const cellsByDay = timetable.cells.reduce((acc, cell) => {
          if (!acc[cell.dayOfWeek]) {
            acc[cell.dayOfWeek] = [];
          }
          acc[cell.dayOfWeek].push(cell);
          return acc;
        }, {} as Record<string, typeof timetable.cells>);

        dayOrder.forEach(day => {
          const cells = cellsByDay[day];
          if (cells && cells.length > 0) {
            console.log(`📅 ${dayNames[day]}`);
            cells.forEach(cell => {
              const subjectDisplay = cell.subject || '(공강)';
              console.log(`    ${cell.period}교시: ${subjectDisplay}`);
            });
            console.log('');
          }
        });
      }
    }

    console.log('========================================');
    console.log('✅ 검증 완료');
    console.log('========================================\n');

  } catch (error) {
    console.error('❌ 에러 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyGanadaSession();
