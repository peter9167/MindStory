import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireStudentAccess } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ studentId: string; sessionId: string }>
}

/**
 * GET /api/teacher/students/[studentId]/sessions/[sessionId]
 * 학생 세션 상세 조회
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { studentId, sessionId } = await params
  const authResult = await requireStudentAccess(request, studentId)
  if (authResult.error) return authResult.error

  try {
    const session = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: studentId
      },
      include: {
        studyGoals: true,
        studySubjects: true,
        projectPlans: {
          include: {
            projectGoals: true,
            studyPlans: true,
            otherPlans: true
          }
        },
        fixedScheduleSettings: {
          include: {
            timeSlots: true
          }
        },
        selfObservations: {
          include: {
            selfObservationRecords: true
          }
        },
        strategicSubjectSelections: {
          include: {
            strategicSubjects: true,
            strategicSubjectPlans: true,
            examScopes: true,
            otherSubjects: true
          }
        },
        schoolTimetables: {
          include: {
            cells: true
          }
        },
        dailySubjectStudies: true,
        roadmapOtherPlans: true,
        monthlyPlans: {
          include: {
            subjectContents: true
          }
        },
        weeklyPlans: true,
        dailyPlans: true
      }
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    return NextResponse.json(session)
  } catch (error) {
    console.error('Error fetching session:', error)
    return NextResponse.json({ error: 'Failed to fetch session' }, { status: 500 })
  }
}

/**
 * PUT /api/teacher/students/[studentId]/sessions/[sessionId]
 * 학생 세션 수정
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { studentId, sessionId } = await params
  const authResult = await requireStudentAccess(request, studentId)
  if (authResult.error) return authResult.error

  try {
    // 세션 존재 확인
    const existingSession = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: studentId
      }
    })

    if (!existingSession) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    const body = await request.json()
    const {
      sessionName,
      description,
      startDate,
      endDate,
      currentStep,
      isCompleted,
      timeManagementCompleted,
      projectPlanningCompleted,
      fixedScheduleCompleted,
      selfObservationCompleted,
      strategicSubjectsCompleted,
      learningRoadmapCompleted,
      monthlyPlanningCompleted,
      disabledSections
    } = body

    const updateData: Record<string, unknown> = {}

    if (sessionName !== undefined) updateData.sessionName = sessionName
    if (description !== undefined) updateData.description = description
    if (startDate !== undefined) updateData.startDate = startDate ? new Date(startDate) : null
    if (endDate !== undefined) updateData.endDate = endDate ? new Date(endDate) : null
    if (currentStep !== undefined) updateData.currentStep = currentStep
    if (isCompleted !== undefined) updateData.isCompleted = isCompleted
    if (timeManagementCompleted !== undefined) updateData.timeManagementCompleted = timeManagementCompleted
    if (projectPlanningCompleted !== undefined) updateData.projectPlanningCompleted = projectPlanningCompleted
    if (fixedScheduleCompleted !== undefined) updateData.fixedScheduleCompleted = fixedScheduleCompleted
    if (selfObservationCompleted !== undefined) updateData.selfObservationCompleted = selfObservationCompleted
    if (strategicSubjectsCompleted !== undefined) updateData.strategicSubjectsCompleted = strategicSubjectsCompleted
    if (learningRoadmapCompleted !== undefined) updateData.learningRoadmapCompleted = learningRoadmapCompleted
    if (monthlyPlanningCompleted !== undefined) updateData.monthlyPlanningCompleted = monthlyPlanningCompleted
    if (disabledSections !== undefined) updateData.disabledSections = disabledSections

    const updatedSession = await prisma.timeManagementSession.update({
      where: { id: sessionId },
      data: updateData
    })

    return NextResponse.json(updatedSession)
  } catch (error) {
    console.error('Error updating session:', error)
    return NextResponse.json({ error: 'Failed to update session' }, { status: 500 })
  }
}

/**
 * DELETE /api/teacher/students/[studentId]/sessions/[sessionId]
 * 학생 세션 삭제
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { studentId, sessionId } = await params
  const authResult = await requireStudentAccess(request, studentId)
  if (authResult.error) return authResult.error

  try {
    // 세션 존재 확인
    const session = await prisma.timeManagementSession.findFirst({
      where: {
        id: sessionId,
        userId: studentId
      }
    })

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    // 세션 삭제 (cascade로 관련 데이터도 삭제됨)
    await prisma.timeManagementSession.delete({
      where: { id: sessionId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting session:', error)
    return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 })
  }
}
