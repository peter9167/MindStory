import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireGroupAccess } from '@/lib/api-auth'

interface RouteParams {
  params: Promise<{ groupId: string; studentId: string }>
}

/**
 * DELETE /api/teacher/groups/[groupId]/students/[studentId]
 * 그룹에서 학생 제거
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { groupId, studentId } = await params
  const authResult = await requireGroupAccess(request, groupId)
  if (authResult.error) return authResult.error

  try {
    // 멤버십 존재 확인
    const membership = await prisma.groupMembership.findUnique({
      where: {
        userId_groupId: { userId: studentId, groupId }
      }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'Student is not a member of this group' },
        { status: 404 }
      )
    }

    // 멤버십 삭제
    await prisma.groupMembership.delete({
      where: {
        userId_groupId: { userId: studentId, groupId }
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing student from group:', error)
    return NextResponse.json({ error: 'Failed to remove student' }, { status: 500 })
  }
}
