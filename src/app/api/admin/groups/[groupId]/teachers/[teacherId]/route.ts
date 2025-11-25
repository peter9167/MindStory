import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ groupId: string; teacherId: string }>
}

/**
 * DELETE /api/admin/groups/[groupId]/teachers/[teacherId]
 * 그룹에서 Teacher 권한 제거
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { groupId, teacherId } = await params

    // TeacherGroup 존재 확인
    const teacherGroup = await prisma.teacherGroup.findUnique({
      where: {
        teacherId_groupId: { teacherId, groupId }
      }
    })

    if (!teacherGroup) {
      return NextResponse.json(
        { error: 'Teacher does not have access to this group' },
        { status: 404 }
      )
    }

    // 권한 제거
    await prisma.teacherGroup.delete({
      where: {
        teacherId_groupId: { teacherId, groupId }
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing teacher from group:', error)
    return NextResponse.json({ error: 'Failed to remove teacher' }, { status: 500 })
  }
}
