import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ groupId: string }>
}

/**
 * GET /api/admin/groups/[groupId]
 * 그룹 상세 조회
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { groupId } = await params

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      include: {
        memberships: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                school: true
              }
            }
          }
        },
        teacherGroups: {
          include: {
            teacher: {
              select: {
                id: true,
                email: true,
                name: true
              }
            }
          }
        }
      }
    })

    if (!group) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 })
    }

    return NextResponse.json({
      id: group.id,
      name: group.name,
      createdAt: group.createdAt,
      students: group.memberships.map(m => ({
        ...m.user,
        joinedAt: m.joinedAt
      })),
      teachers: group.teacherGroups.map(tg => ({
        ...tg.teacher,
        assignedAt: tg.assignedAt
      }))
    })
  } catch (error) {
    console.error('Error fetching group:', error)
    return NextResponse.json({ error: 'Failed to fetch group' }, { status: 500 })
  }
}

/**
 * PATCH /api/admin/groups/[groupId]
 * 그룹 정보 수정
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { groupId } = await params
    const body = await request.json()
    const { name } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Group name is required' },
        { status: 400 }
      )
    }

    const trimmedName = name.trim()

    // 중복 이름 확인 (자기 자신 제외)
    const existingGroup = await prisma.group.findFirst({
      where: {
        name: trimmedName,
        NOT: { id: groupId }
      }
    })

    if (existingGroup) {
      return NextResponse.json(
        { error: 'Group with this name already exists' },
        { status: 409 }
      )
    }

    const group = await prisma.group.update({
      where: { id: groupId },
      data: { name: trimmedName }
    })

    return NextResponse.json(group)
  } catch (error) {
    console.error('Error updating group:', error)
    return NextResponse.json({ error: 'Failed to update group' }, { status: 500 })
  }
}

/**
 * DELETE /api/admin/groups/[groupId]
 * 그룹 삭제
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // 그룹 삭제 (cascade로 memberships, teacherGroups도 삭제됨)
    await prisma.group.delete({
      where: { id: groupId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting group:', error)
    return NextResponse.json({ error: 'Failed to delete group' }, { status: 500 })
  }
}
