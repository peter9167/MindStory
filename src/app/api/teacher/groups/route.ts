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
