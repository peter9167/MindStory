import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// POST /api/time-management/batch-save - 여러 데이터를 한 번에 저장
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
	console.log(body);
    const { 
      sessionId,
      studySubjects = [],
      weeklySchedules = [],
      monthlyPlans = [],
      projectPlanning,
    } = body;

    // console.log('[배치 저장] 요청 데이터:', {
    //   sessionId,
    //   studySubjectsCount: studySubjects.length,
    //   weeklySchedulesCount: weeklySchedules.length,
    //   monthlyPlansCount: monthlyPlans.length,
    //   studySubjectsData: studySubjects.slice(0, 2), // 처음 2개만 로그
    //   userId: authResult.user!.id
    // });

    // 트랜잭션으로 모든 데이터를 한 번에 처리
    const result = await prisma.$transaction(async (prisma) => {
      const results: any = {};

      // 1. 학습 현황 저장
      if (studySubjects.length > 0) {
        // 기존 세션 데이터 삭제 (덮어쓰기)
        if (sessionId) {
          await prisma.studySubject.deleteMany({
            where: {
              userId: authResult.user!.id,
              sessionId // sessionId : sessionId
            }
          });
        }

        const createdSubjects = await Promise.all( // Promise.all 은 동시에 비동기 함수들을 실행시킬 수 있음. 순차적으로 실행하지 않음.
          studySubjects.map((subject: any) => {
			return prisma.studySubject.create({
              data: {
                userId: authResult.user!.id,
                sessionId: sessionId || null,
                subject: subject.subject.trim(),
                textbook: subject.textbook.trim(),
                purpose: subject.purpose.trim(),
                priority: subject.priority || 'MEDIUM',
                weeklyHours: parseInt(subject.weeklyHours) || 0,
                periodStartDate: subject.periodStartDate ? new Date(subject.periodStartDate) : null,
                periodEndDate: subject.periodEndDate ? new Date(subject.periodEndDate) : null,
                rolePerformance: subject.rolePerformance.trim(),
              }
            })
		  })
        );
        results.studySubjects = createdSubjects;
      }

      // 2. 주간 일정표 저장
      if (weeklySchedules.length > 0) {
        // 기존 활성 일정표 비활성화
        if (sessionId) {
          await prisma.weeklySchedule.updateMany({
            where: {
              userId: authResult.user!.id,
              sessionId,
              isActive: true
            },
            data: { isActive: false }
          });
        }

        const createdSchedules = [];
        for (const schedule of weeklySchedules) {
          const createdSchedule = await prisma.weeklySchedule.create({
            data: {
              userId: authResult.user!.id,
              sessionId: sessionId || null,
              name: schedule.name.trim(),
              startDate: new Date(schedule.startDate),
              endDate: new Date(schedule.endDate),
              isActive: true,
            }
          });

          // 시간 슬롯 추가
          if (schedule.timeSlots && schedule.timeSlots.length > 0) {
            await prisma.timeSlot.createMany({
              data: schedule.timeSlots.map((slot: any) => ({
                weeklyScheduleId: createdSchedule.id,
                day: slot.day,
                startTime: slot.startTime,
                endTime: slot.endTime,
                activity: slot.activity.trim(),
                category: slot.category || 'STUDY',
                color: slot.color,
                description: slot.description?.trim(),
              }))
            });
          }

          createdSchedules.push(createdSchedule);
        }
        results.weeklySchedules = createdSchedules;
      }

      // 3. 월간 계획 저장
      if (monthlyPlans.length > 0) {
        // 기존 세션 월간 계획 삭제
        if (sessionId) {
          await prisma.monthlyPlan.deleteMany({
            where: {
              userId: authResult.user!.id,
              sessionId
            }
          });
        }

        const createdPlans = [];
        for (const plan of monthlyPlans) {
          const createdPlan = await prisma.monthlyPlan.create({
            data: {
              userId: authResult.user!.id,
              sessionId: sessionId || null,
              title: plan.title.trim(),
              date: new Date(plan.date),
              description: plan.description?.trim(),
              backgroundColor: plan.backgroundColor,
              borderColor: plan.borderColor,
            }
          });

          // 일일 학습 계획 추가
          if (plan.dailyStudyPlan) {
            const studyPlan = await prisma.dailyStudyPlan.create({
              data: {
                monthlyPlanId: createdPlan.id,
                meta: plan.dailyStudyPlan.meta,
              }
            });


            // 과목별 학습 내용
            if (plan.dailyStudyPlan.subjectContents?.length > 0) {
              await prisma.subjectContent.createMany({
                data: plan.dailyStudyPlan.subjectContents.map((content: any) => ({
                  dailyStudyPlanId: studyPlan.id,
                  subject: content.subject.trim(),
                  content: content.content.trim(),
                }))
              });
            }
          }

          createdPlans.push(createdPlan);
        }
        results.monthlyPlans = createdPlans;
      }

      // 4. 프로젝트 계획 저장
      if (projectPlanning) {
        let projectPlanId: string;

        // 4-1. 프로젝트 계획 저장/업데이트
        if (projectPlanning.projectPlan) {
          // 기존 프로젝트 계획 찾기
          const existingProjectPlan = await prisma.projectPlan.findFirst({
            where: {
              userId: authResult.user!.id,
              sessionId
            }
          });

          if (existingProjectPlan) {
            // 업데이트
            const updatedPlan = await prisma.projectPlan.update({
              where: { id: existingProjectPlan.id },
              data: {
                projectName: projectPlanning.projectPlan.projectName?.trim() || '',
                strategy: projectPlanning.projectPlan.strategy?.trim() || '',
              }
            });
            projectPlanId = updatedPlan.id;
          } else {
            // 생성
            const createdPlan = await prisma.projectPlan.create({
              data: {
                userId: authResult.user!.id,
                sessionId: sessionId || '',
                projectName: projectPlanning.projectPlan.projectName?.trim() || '',
                strategy: projectPlanning.projectPlan.strategy?.trim() || '',
              }
            });
            projectPlanId = createdPlan.id;
          }
        } else {
          // projectPlan이 없으면 기존 계획 찾기
          const existingProjectPlan = await prisma.projectPlan.findFirst({
            where: {
              userId: authResult.user!.id,
              sessionId
            }
          });
          if (!existingProjectPlan) {
            // 기본 프로젝트 계획 생성
            const createdPlan = await prisma.projectPlan.create({
              data: {
                userId: authResult.user!.id,
                sessionId: sessionId || '',
                projectName: '',
                strategy: '',
              }
            });
            projectPlanId = createdPlan.id;
          } else {
            projectPlanId = existingProjectPlan.id;
          }
        }

        // 4-2. 프로젝트 목표 저장
        if (projectPlanning.projectGoals !== undefined) {
          // 기존 목표 삭제
          await prisma.projectGoal.deleteMany({
            where: {
              projectPlanId
            }
          });

          // 새로운 목표가 있는 경우에만 생성
          if (projectPlanning.projectGoals.length > 0) {
            const createdGoals = await prisma.projectGoal.createMany({
              data: projectPlanning.projectGoals.map((goal: any) => ({
                projectPlanId,
                category: goal.category || '',
                goal: goal.goal?.trim() || '',
                confirmed: goal.confirmed || false,
              }))
            });
            results.projectGoals = createdGoals;
          } else {
            results.projectGoals = { count: 0 };
          }
        }

        // 4-3. 학습 계획 저장
        if (projectPlanning.studyPlans !== undefined) {
          // 기존 학습 계획 삭제
          await prisma.studyPlan.deleteMany({
            where: {
              projectPlanId
            }
          });

          // 새로운 학습 계획이 있는 경우에만 생성
          if (projectPlanning.studyPlans.length > 0) {
            const createdStudyPlans = await prisma.studyPlan.createMany({
              data: projectPlanning.studyPlans.map((plan: any) => ({
                projectPlanId,
                subject: plan.subject?.trim() || '',
                learningContent: plan.learningContent?.trim() || '',
                resources: plan.resources?.trim() || '',
                expectedHours: parseInt(plan.expectedHours) || 0,
                confirmed: plan.confirmed || false,
              }))
            });
            results.studyPlans = createdStudyPlans;
          } else {
            results.studyPlans = { count: 0 };
          }
        }

        // 4-4. 기타 계획 저장
        if (projectPlanning.otherPlans !== undefined) {
          // 기존 기타 계획 삭제
          await prisma.otherPlan.deleteMany({
            where: {
              projectPlanId
            }
          });

          // 새로운 기타 계획이 있는 경우에만 생성
          if (projectPlanning.otherPlans.length > 0) {
            const createdOtherPlans = await prisma.otherPlan.createMany({
              data: projectPlanning.otherPlans.map((plan: any) => ({
                projectPlanId,
                planContent: plan.planContent?.trim() || '',
                expectedPeriodStartDate: plan.expectedPeriodStartDate ? new Date(plan.expectedPeriodStartDate) : null,
                expectedPeriodEndDate: plan.expectedPeriodEndDate ? new Date(plan.expectedPeriodEndDate) : null,
                confirmed: plan.confirmed || false,
              }))
            });
            results.otherPlans = createdOtherPlans;
          } else {
            results.otherPlans = { count: 0 };
          }
        }

        results.projectPlanning = 'saved';
      }

      return results;
    });

    // console.log('[배치 저장] 성공:', {
    //   studySubjectsCreated: result.studySubjects?.length || 0,
    //   weeklySchedulesCreated: result.weeklySchedules?.length || 0,
    //   monthlyPlansCreated: result.monthlyPlans?.length || 0
    // });

    return NextResponse.json({
      success: true,
      data: result,
      message: '모든 데이터가 성공적으로 저장되었습니다.',
    });

  } catch (error) {
    console.error('[배치 저장] 오류:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: '배치 저장 중 오류가 발생했습니다.',
        error: error instanceof Error ? error.message : String(error)
      },
      { status: 500 }
    );
  }
}