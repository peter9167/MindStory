import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin } from '@/lib/api-auth'
import { UserRole } from '@prisma/client'

interface RouteParams {
  params: Promise<{ userId: string }>
}

/**
 * PATCH /api/admin/users/[userId]/role
 * 사용자 역할 변경
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const authResult = await requireAdmin(request)
  if (authResult.error) return authResult.error

  try {
    const { userId } = await params
    const body = await request.json()
    const { role } = body

    // 역할 유효성 검사
    if (!role || !['admin', 'teacher', 'normal'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be one of: admin, teacher, normal' },
        { status: 400 }
      )
    }

    // 자기 자신의 역할은 변경 불가
    if (userId === authResult.user!.id) {
      return NextResponse.json(
        { error: 'Cannot change your own role' },
        { status: 400 }
      )
    }

    // 대상 사용자 존재 확인
    const targetUser = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // 역할 변경
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role: role as UserRole },
      select: {
        id: true,
        email: true,
        name: true,
        role: true
      }
    })

    // teacher -> normal 변경 시 TeacherGroup 관계 정리
    if (targetUser.role === 'teacher' && role === 'normal') {
      await prisma.teacherGroup.deleteMany({
        where: { teacherId: userId }
      })
    }

    return NextResponse.json(updatedUser)
  } catch (error) {
    console.error('Error updating user role:', error)
    return NextResponse.json({ error: 'Failed to update user role' }, { status: 500 })
  }
}
