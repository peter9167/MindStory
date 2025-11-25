import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ groupId: string }>
}

/**
 * GET /api/admin/groups/[groupId]/teachers
 * 그룹의 Teacher 목록 조회
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId }
    })

    if (!group) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    const teacherGroups = await prisma.teacherGroup.findMany({
      where: { groupId },
      include: {
        teacher: {
          select: {
            id: true,
            email: true,
            name: true,
            school: true
          }
        }
      },
      orderBy: { assignedAt: 'desc' }
    })

    const teachers = teacherGroups.map(tg => ({
      ...tg.teacher,
      assignedAt: tg.assignedAt
    }))

    return NextResponse.json({ teachers })
  } catch (error) {
    console.error('Error fetching group teachers:', error)
    return NextResponse.json({ error: 'Failed to fetch teachers' }, { status: 500 })
  }
}

/**
 * POST /api/admin/groups/[groupId]/teachers
 * 그룹에 Teacher 권한 부여
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { groupId } = await params
    const body = await request.json()
    const { teacherId } = body

    if (!teacherId) {
      return NextResponse.json(
        { error: 'Teacher ID is required' },
        { status: 400 }
      )
    }

    // 그룹 존재 확인
    const group = await prisma.group.findUnique({
      where: { id: groupId }
    })

    if (!group) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    // 대상 사용자 확인
    const targetUser = await prisma.user.findUnique({
      where: { id: teacherId }
    })

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 역할이 teacher인지 확인
    if (targetUser.role !== 'teacher') {
      return NextResponse.json(
        { error: 'User must have teacher role first' },
        { status: 400 }
      )
    }

    // 이미 권한이 있는지 확인
    const existingTeacherGroup = await prisma.teacherGroup.findUnique({
      where: {
        teacherId_groupId: { teacherId, groupId }
      }
    })

    if (existingTeacherGroup) {
      return NextResponse.json(
        { error: 'Teacher already has access to this group' },
        { status: 409 }
      )
    }

    // Teacher 권한 부여
    const teacherGroup = await prisma.teacherGroup.create({
      data: {
        teacherId,
        groupId,
        assignedBy: authResult.user!.id
      },
      include: {
        teacher: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    })

    return NextResponse.json({
      ...teacherGroup.teacher,
      assignedAt: teacherGroup.assignedAt
    }, { status: 201 })
  } catch (error) {
    console.error('Error assigning teacher to group:', error)
    return NextResponse.json({ error: 'Failed to assign teacher' }, { status: 500 })
  }
}
