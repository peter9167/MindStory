import { prisma } from '@/lib/prisma'
import { UserRole } from '@prisma/client'

export interface AuthenticatedUser {
  id: string
  email: string
  role: UserRole
}

/**
 * 사용자 역할 정보 조회
 */
export async function getUserWithRole(userId: string): Promise<AuthenticatedUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true }
  })
  return user
}

/**
 * Admin 권한 확인
 */
export function isAdmin(role: UserRole): boolean {
  return role === 'admin'
}

/**
 * Teacher 권한 확인 (admin도 teacher 권한 보유)
 */
export function isTeacher(role: UserRole): boolean {
  return role === 'teacher' || role === 'admin'
}

/**
 * Teacher가 특정 그룹에 대한 권한이 있는지 확인
 */
export async function hasGroupAccess(userId: string, groupId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true }
  })

  if (!user) return false
  if (user.role === 'admin') return true

  if (user.role === 'teacher') {
    const teacherGroup = await prisma.teacherGroup.findUnique({
      where: {
        teacherId_groupId: { teacherId: userId, groupId }
      }
    })
    return !!teacherGroup
  }

  return false
}

/**
 * Teacher/Admin이 학생의 세션에 접근 가능한지 확인
 * (해당 학생이 Teacher가 관리하는 그룹에 속해 있는지)
 */
export async function canAccessStudentSession(
  userId: string,
  studentId: string
): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true }
  })

  if (!user) return false
  if (user.role === 'admin') return true

  if (user.role === 'teacher') {
    // Teacher가 관리하는 그룹 ID 목록
    const teacherGroups = await prisma.teacherGroup.findMany({
      where: { teacherId: userId },
      select: { groupId: true }
    })

    const teacherGroupIds = teacherGroups.map(tg => tg.groupId)

    // 학생이 Teacher가 관리하는 그룹 중 하나에 속해 있는지 확인
    const studentInTeacherGroup = await prisma.groupMembership.findFirst({
      where: {
        userId: studentId,
        groupId: { in: teacherGroupIds }
      }
    })

    return !!studentInTeacherGroup
  }

  return false
}

/**
 * 학생이 특정 그룹에 속해있는지 확인
 */
export async function isStudentInGroup(studentId: string, groupId: string): Promise<boolean> {
  const membership = await prisma.groupMembership.findUnique({
    where: {
      userId_groupId: { userId: studentId, groupId }
    }
  })
  return !!membership
}
