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
    const { 
      sessionId,
      studySubjects = [],
      weeklySchedules = [],
      monthlyPlans = [],
      weeklyPlanRows = [],
      projectPlanning = null,
      strategicSubjects = null,
      selfObservation = null
    } = body;

    console.log('[배치 저장] 요청 데이터:', {
      sessionId,
      studySubjectsCount: studySubjects.length,
      weeklySchedulesCount: weeklySchedules.length,
      monthlyPlansCount: monthlyPlans.length,
      weeklyPlanRowsCount: weeklyPlanRows.length,
      studySubjectsData: studySubjects.slice(0, 2), // 처음 2개만 로그
      userId: authResult.user!.id
    });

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
              sessionId: sessionId
            }
          });
        }

        const createdSubjects = await Promise.all(
          studySubjects.map((subject: any) =>
            prisma.studySubject.create({
              data: {
                userId: authResult.user!.id,
                sessionId: sessionId || null,
                subject: subject.subject.trim(),
                textbook: subject.textbook.trim(),
                purpose: subject.purpose.trim(),
                priority: subject.priority || 'MEDIUM',
                weeklyHours: parseInt(subject.weeklyHours) || 0,
                period: subject.period.trim(),
                rolePerformance: subject.rolePerformance.trim(),
              }
            })
          )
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
              sessionId: sessionId,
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
              sessionId: sessionId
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

            // 학습 태도 데이터
            if (plan.dailyStudyPlan.attitudes?.length > 0) {
              await prisma.learningAttitude.createMany({
                data: plan.dailyStudyPlan.attitudes.map((attitude: any) => ({
                  dailyStudyPlanId: studyPlan.id,
                  type: attitude.type,
                  isChecked: attitude.isChecked || false,
                  startTime: attitude.startTime,
                  endTime: attitude.endTime,
                }))
              });
            }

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

      // 4. 주간 계획 행 저장
      if (weeklyPlanRows.length > 0) {
        // 기존 세션 주간 계획 삭제
        if (sessionId) {
          await prisma.weeklyPlanRow.deleteMany({
            where: {
              userId: authResult.user!.id,
              sessionId: sessionId
            }
          });
        }

        const createdRows = await Promise.all(
          weeklyPlanRows.map((row: any) =>
            prisma.weeklyPlanRow.create({
              data: {
                userId: authResult.user!.id,
                sessionId: sessionId || null,
                weekLabel: row.weekLabel,
                startDate: row.startDate ? new Date(row.startDate) : null,
                endDate: row.endDate ? new Date(row.endDate) : null,
                monday: row.monday || '',
                tuesday: row.tuesday || '',
                wednesday: row.wednesday || '',
                thursday: row.thursday || '',
                friday: row.friday || '',
                saturday: row.saturday || '',
                sunday: row.sunday || '',
                mondayCompleted: row.mondayCompleted || false,
                tuesdayCompleted: row.tuesdayCompleted || false,
                wednesdayCompleted: row.wednesdayCompleted || false,
                thursdayCompleted: row.thursdayCompleted || false,
                fridayCompleted: row.fridayCompleted || false,
                saturdayCompleted: row.saturdayCompleted || false,
                sundayCompleted: row.sundayCompleted || false,
              }
            })
          )
        );
        results.weeklyPlanRows = createdRows;
      }

      return results;
    });

    console.log('[배치 저장] 성공:', {
      studySubjectsCreated: result.studySubjects?.length || 0,
      weeklySchedulesCreated: result.weeklySchedules?.length || 0,
      monthlyPlansCreated: result.monthlyPlans?.length || 0,
      weeklyPlanRowsCreated: result.weeklyPlanRows?.length || 0
    });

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