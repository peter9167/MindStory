import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTeacher } from '@/lib/api-auth'

/**
 * GET /api/teacher/groups
 * Teacher의 담당 그룹 목록 조회
 */
export async function GET(request: NextRequest) {
  const authResult = await requireTeacher(request)
  if (authResult.error) return authResult.error

  try {
    const user = authResult.user!

    // Admin은 모든 그룹 조회 가능
    if (user.role === 'admin') {
      const groups = await prisma.group.findMany({
        include: {
          _count: {
            select: {
              memberships: true
            }
          }
        },
        orderBy: { name: 'asc' }
      })

      return NextResponse.json({
        groups: groups.map(g => ({
          id: g.id,
          name: g.name,
          studentCount: g._count.memberships
        }))
      })
    }

    // Teacher는 자신에게 할당된 그룹만 조회
    const teacherGroups = await prisma.teacherGroup.findMany({
      where: { teacherId: user.id },
      include: {
        group: {
          include: {
            _count: {
              select: {
                memberships: true
              }
            }
          }
        }
      },
      orderBy: { group: { name: 'asc' } }
    })

    return NextResponse.json({
      groups: teacherGroups.map(tg => ({
        id: tg.group.id,
        name: tg.group.name,
        studentCount: tg.group._count.memberships
      }))
    })
  } catch (error) {
    console.error('Error fetching teacher groups:', error)
    return NextResponse.json({ error: 'Failed to fetch groups' }, { status: 500 })
  }
}

/**
 * POST /api/teacher/groups
 * Teacher가 새 그룹 생성 + 자동으로 담당 교사 등록
 */
export async function POST(request: NextRequest) {
  const authResult = await requireTeacher(request)
  if (authResult.error) return authResult.error

  try {
    const user = authResult.user!
    const body = await request.json()
    const { name } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Group name is required' },
        { status: 400 }
      )
    }

    const trimmedName = name.trim()

    // 중복 이름 확인
    const existingGroup = await prisma.group.findUnique({
      where: { name: trimmedName }
    })

    if (existingGroup) {
      return NextResponse.json(
        { error: 'Group with this name already exists' },
        { status: 409 }
      )
    }

    // 트랜잭션으로 그룹 생성 + TeacherGroup 자동 등록
    const group = await prisma.$transaction(async (tx) => {
      // 1. 그룹 생성
      const newGroup = await tx.group.create({
        data: {
          name: trimmedName,
          createdBy: user.id
        }
      })

      // 2. 생성자를 담당 교사로 자동 등록
      await tx.teacherGroup.create({
        data: {
          teacherId: user.id,
          groupId: newGroup.id,
          assignedBy: user.id  // 자기 자신이 할당
        }
      })

      return newGroup
    })

    return NextResponse.json({
      id: group.id,
      name: group.name,
      studentCount: 0
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating teacher group:', error)
    return NextResponse.json({ error: 'Failed to create group' }, { status: 500 })
  }
}
