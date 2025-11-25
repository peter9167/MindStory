import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireStudentAccess } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ studentId: string }>
}

/**
 * GET /api/teacher/students/[studentId]/sessions
 * 학생의 세션 목록 조회
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { studentId } = await params
  const authResult = await requireStudentAccess(request, studentId)
  if (authResult.error) return authResult.error

  try {
    // 학생 정보 조회
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        email: true,
        name: true,
        school: true,
        grade: true
      }
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    // 세션 목록 조회
    const sessions = await prisma.timeManagementSession.findMany({
      where: { userId: studentId },
      select: {
        id: true,
        sessionName: true,
        description: true,
        startDate: true,
        endDate: true,
        currentStep: true,
        isCompleted: true,
        timeManagementCompleted: true,
        projectPlanningCompleted: true,
        fixedScheduleCompleted: true,
        selfObservationCompleted: true,
        strategicSubjectsCompleted: true,
        learningRoadmapCompleted: true,
        monthlyPlanningCompleted: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      student,
      sessions
    })
  } catch (error) {
    console.error('Error fetching student sessions:', error)
    return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 })
  }
}

/**
 * POST /api/teacher/students/[studentId]/sessions
 * 학생을 위한 새 세션 생성
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { studentId } = await params
  const authResult = await requireStudentAccess(request, studentId)
  if (authResult.error) return authResult.error

  try {
    const body = await request.json()
    const { sessionName, description, startDate, endDate } = body

    if (!sessionName || typeof sessionName !== 'string' || sessionName.trim().length === 0) {
      return NextResponse.json(
        { error: 'Session name is required' },
        { status: 400 }
      )
    }

    const session = await prisma.timeManagementSession.create({
      data: {
        userId: studentId,
        sessionName: sessionName.trim(),
        description: description || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null
      }
    })

    return NextResponse.json(session, { status: 201 })
  } catch (error) {
    console.error('Error creating session:', error)
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
  }
}
