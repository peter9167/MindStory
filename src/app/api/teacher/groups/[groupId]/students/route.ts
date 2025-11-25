import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireGroupAccess } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ groupId: string }>
}

/**
 * GET /api/teacher/groups/[groupId]/students
 * 그룹의 학생 목록 조회
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { groupId } = await params
  const authResult = await requireGroupAccess(request, groupId)
  if (authResult.error) return authResult.error

  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''

    const where = {
      groupId,
      ...(search ? {
        user: {
          OR: [
            { email: { contains: search, mode: 'insensitive' as const } },
            { name: { contains: search, mode: 'insensitive' as const } }
          ]
        }
      } : {})
    }

    const memberships = await prisma.groupMembership.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            school: true,
            grade: true,
            _count: {
              select: {
                timeManagementSessions: true
              }
            }
          }
        }
      },
      orderBy: { joinedAt: 'desc' }
    })

    const students = memberships.map(m => ({
      id: m.user.id,
      email: m.user.email,
      name: m.user.name,
      school: m.user.school,
      grade: m.user.grade,
      sessionCount: m.user._count.timeManagementSessions,
      joinedAt: m.joinedAt
    }))

    return NextResponse.json({ students })
  } catch (error) {
    console.error('Error fetching group students:', error)
    return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 })
  }
}

/**
 * POST /api/teacher/groups/[groupId]/students
 * 그룹에 학생 추가 (이메일로 검색하여 추가)
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { groupId } = await params
  const authResult = await requireGroupAccess(request, groupId)
  if (authResult.error) return authResult.error

  try {
    const body = await request.json()
    const { userId, email } = body

    // userId 또는 email 중 하나는 필수
    if (!userId && !email) {
      return NextResponse.json(
        { error: 'User ID or email is required' },
        { status: 400 }
      )
    }

    // 대상 사용자 찾기
    let targetUser
    if (userId) {
      targetUser = await prisma.user.findUnique({
        where: { id: userId }
      })
    } else {
      targetUser = await prisma.user.findUnique({
        where: { email: email.trim().toLowerCase() }
      })
    }

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 이미 그룹에 속해있는지 확인
    const existingMembership = await prisma.groupMembership.findUnique({
      where: {
        userId_groupId: { userId: targetUser.id, groupId }
      }
    })

    if (existingMembership) {
      return NextResponse.json(
        { error: 'User is already a member of this group' },
        { status: 409 }
      )
    }

    // 그룹에 추가
    const membership = await prisma.groupMembership.create({
      data: {
        userId: targetUser.id,
        groupId,
        addedBy: authResult.user!.id
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            school: true,
            grade: true
          }
        }
      }
    })

    return NextResponse.json({
      id: membership.user.id,
      email: membership.user.email,
      name: membership.user.name,
      school: membership.user.school,
      grade: membership.user.grade,
      joinedAt: membership.joinedAt
    }, { status: 201 })
  } catch (error) {
    console.error('Error adding student to group:', error)
    return NextResponse.json({ error: 'Failed to add student' }, { status: 500 })
  }
}
