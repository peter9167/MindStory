import { NextRequest, NextResponse } from 'next/server';
import { verifyTokenFromRequest } from '@/lib/auth';
import { generateMonthlyPlan, MonthlyPlanInput } from '@/lib/ai-monthly-plan-generator';
import { prisma } from '@/lib/prisma';

// POST /api/ai/generate-monthly-plan - AI 월간 계획 생성
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    // 개발 환경에서 인증 실패시 기본 사용자 ID 사용
    let userId = authResult.user?.id;
    if (!authResult.success || !authResult.user) {
      if (process.env.NODE_ENV === 'development') {
        console.log('개발 환경: 인증 실패시 기본 사용자 ID 사용');
        userId = '26a26d9a-e16c-4080-8133-fa186d8cfeb8'; // 실제 DB에 있는 사용자 ID
      } else {
        return NextResponse.json(
          { success: false, message: '인증이 필요합니다.' },
          { status: 401 }
        );
      }
    }

    const body = await request.json();
    const { selectedMonth } = body;

    // 모든 시간관리 데이터 자동 수집
    const monthlyPlanData = await collectAllTimeManagementData(userId!, selectedMonth);
    
    // AI 월간 계획 생성
    const generatedPlan = await generateMonthlyPlan(monthlyPlanData);

    return NextResponse.json({
      success: true,
      data: generatedPlan,
      message: 'AI 월간 계획이 생성되었습니다.',
    });

  } catch (error) {
    console.error('AI 월간 계획 생성 오류:', error);
    return NextResponse.json(
      { success: false, message: 'AI 월간 계획 생성에 실패했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 사용자의 모든 시간관리 데이터 수집
 */
async function collectAllTimeManagementData(userId: string, selectedMonth?: string): Promise<MonthlyPlanInput> {
  try {
    // 1. 학습 현황 데이터
    const studySubjects = await prisma.studySubject.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    // 2. 고정 시간표 데이터
    const weeklySchedules = await prisma.weeklySchedule.findMany({
      where: { userId },
      include: { timeSlots: true },
      orderBy: { createdAt: 'desc' }
    });

    // 3. TODO: Update to use proper models instead of WeeklyPlanRow
    const weeklyPlanRows: any[] = [];
    // const weeklyPlanRows = await prisma.weeklyPlanRow.findMany({
    //   where: { userId },
    //   orderBy: { createdAt: 'desc' }
    // });

    // 자기관찰 데이터 추출
    const selfObsBasic = weeklyPlanRows.find(row => row.weekLabel === 'SELF_OBS_BASIC');
    const selfObsRows = weeklyPlanRows.filter(row => row.weekLabel.startsWith('SO_'));
    
    // 전략적 과목 선택 데이터 추출  
    const strategicRows = weeklyPlanRows.filter(row => 
      row.weekLabel.startsWith('STRATEGIC_') || row.weekLabel.startsWith('MAIN_') || row.weekLabel.startsWith('OTHER_')
    );

    // 프로젝트 계획 데이터 추출
    const projectRows = weeklyPlanRows.filter(row => 
      row.weekLabel.startsWith('PROJECT_') || row.weekLabel.startsWith('GOAL_') || row.weekLabel.startsWith('STUDY_PLAN_') || row.weekLabel.startsWith('OTHER_PLAN_')
    );

    // 학습 로드맵 데이터 추출
    const learningRoadmapRows = weeklyPlanRows.filter(row => 
      row.weekLabel.startsWith('LR_PERIOD_') || row.weekLabel.startsWith('LR_SUBJECT_') || row.weekLabel.startsWith('LR_PLAN_')
    );

    // 고정 시간표 관련 데이터 추출
    const activeSchedule = weeklySchedules[0];
    const netTimeRow = weeklyPlanRows.find(row => row.weekLabel === 'NET_TIME');
    const fixedTimeRows = weeklyPlanRows.filter(row => row.weekLabel.startsWith('FIX_'));

    // 기존 주차별 계획 데이터 추출
    const existingWeeklyPlans = weeklyPlanRows.filter(row => 
      row.weekLabel.includes('주차') || row.weekLabel.includes('WEEK')
    );

    // 데이터 구조화
    const input: MonthlyPlanInput = {
      // 학습 현황
      studySubjects: studySubjects.map(subject => ({
        subject: subject.subject,
        textbook: subject.textbook,
        purpose: subject.purpose,
        priority: subject.priority, // 이미 한국어
        weeklyHours: subject.weeklyHours,
        period: subject.periodStartDate && subject.periodEndDate 
          ? `${subject.periodStartDate.toISOString().split('T')[0]} ~ ${subject.periodEndDate.toISOString().split('T')[0]}`
          : subject.periodStartDate 
          ? `${subject.periodStartDate.toISOString().split('T')[0]} ~`
          : subject.periodEndDate
          ? `~ ${subject.periodEndDate.toISOString().split('T')[0]}`
          : '미정'
      })),

      // 전략적 과목 선택 데이터
      strategicSubjects: strategicRows
        .filter(row => row.weekLabel.startsWith('MAIN_') || row.weekLabel.startsWith('OTHER_'))
        .map(row => ({
          subjectName: row.monday || '',
          targetScore: row.tuesday || '',
          grade: row.wednesday || '',
          resources: row.thursday || ''
        })),

      // 학습 로드맵 데이터
      learningRoadmap: learningRoadmapRows.length > 0 ? {
        subjectStudies: learningRoadmapRows
          .filter(row => row.weekLabel.startsWith('LR_SUBJECT_'))
          .map(row => ({
            subject: row.monday || '',
            studyContent: row.tuesday || '',
            studyAmount: row.wednesday || '',
            studyTime: row.thursday || '',
            dailyGoal: row.friday || '',
            studyDate: row.saturday || ''
          }))
      } : undefined,

      // 자기관찰 데이터
      selfObservation: selfObsBasic ? {
        observationName: selfObsBasic.monday || '',
        observationDate: selfObsBasic.tuesday || '',
        observationRows: selfObsRows.map(row => ({
          time: row.tuesday || '',
          content: row.thursday || '',
          satisfaction: row.wednesday || '',
          obstacles: row.monday || '',
          improvements: row.friday || ''
        }))
      } : undefined,

      // 프로젝트 계획 데이터
      projectPlanning: projectRows.length > 0 ? {
        projectName: projectRows.find(row => row.weekLabel === 'PROJECT_BASIC')?.monday || '',
        projectGoal: projectRows.find(row => row.weekLabel === 'PROJECT_BASIC')?.tuesday || '',
        strategy: projectRows.find(row => row.weekLabel === 'PROJECT_BASIC')?.wednesday || '',
        projectGoals: projectRows
          .filter(row => row.weekLabel.startsWith('GOAL_'))
          .map(row => ({
            goal: row.monday || '',
            method: row.tuesday || '',
            period: row.wednesday || ''
          })),
        studyPlans: projectRows
          .filter(row => row.weekLabel.startsWith('STUDY_PLAN_'))
          .map(row => ({
            subject: row.monday || '',
            goal: row.tuesday || '',
            method: row.wednesday || '',
            period: row.thursday || ''
          }))
      } : undefined,

      // 고정 시간표 관리 데이터
      fixedSchedule: activeSchedule ? {
        scheduleName: activeSchedule.name,
        startDate: activeSchedule.startDate?.toISOString().split('T')[0] || '',
        endDate: activeSchedule.endDate?.toISOString().split('T')[0] || '',
        timeSlots: activeSchedule.timeSlots?.map(slot => ({
          day: slot.day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          activity: slot.activity
        })) || [],
        netStudyTime: netTimeRow ? {
          monday: parseInt(netTimeRow.monday || '0'),
          tuesday: parseInt(netTimeRow.tuesday || '0'),
          wednesday: parseInt(netTimeRow.wednesday || '0'),
          thursday: parseInt(netTimeRow.thursday || '0'),
          friday: parseInt(netTimeRow.friday || '0'),
          saturday: parseInt(netTimeRow.saturday || '0'),
          sunday: parseInt(netTimeRow.sunday || '0'),
        } : undefined,
        fixedTimeChecks: fixedTimeRows.map(row => ({
          timeSlot: row.weekLabel.replace('FIX_', '').replace('_', ':').replace('_', '-'),
          monday: row.monday === 'CHECKED',
          tuesday: row.tuesday === 'CHECKED',
          wednesday: row.wednesday === 'CHECKED',
          thursday: row.thursday === 'CHECKED',
          friday: row.friday === 'CHECKED',
          saturday: row.saturday === 'CHECKED',
          sunday: row.sunday === 'CHECKED',
        }))
      } : undefined,

      // 선택된 월
      selectedMonth,
      
      // 기존 주차별 계획
      existingWeeklyPlans: existingWeeklyPlans.map(plan => ({
        id: plan.id,
        weekLabel: plan.weekLabel,
        monday: plan.monday,
        tuesday: plan.tuesday,
        wednesday: plan.wednesday,
        thursday: plan.thursday,
        friday: plan.friday,
        saturday: plan.saturday,
        sunday: plan.sunday
      }))
    };

    return input;

  } catch (error) {
    console.error('시간관리 데이터 수집 실패:', error);
    return { selectedMonth }; // 최소한 selectedMonth만 반환
  }
}