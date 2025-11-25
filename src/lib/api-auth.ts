import { NextRequest, NextResponse } from 'next/server'
import { verifyTokenFromRequest } from '@/lib/auth'
import { getUserWithRole, isAdmin, isTeacher, hasGroupAccess, canAccessStudentSession, AuthenticatedUser } from '@/lib/auth-utils'
import { prisma } from '@/lib/prisma'

interface AuthResult {
  user?: AuthenticatedUser
  error?: NextResponse
}

interface SessionAuthResult extends AuthResult {
  targetUserId?: string  // 세션 소유자의 userId (Teacher가 학생 세션 접근 시 학생의 ID)
}

/**
 * 인증된 사용자 정보 반환
 */
export async function requireAuth(request: NextRequest): Promise<AuthResult> {
  const auth = await verifyTokenFromRequest(request)
  if (!auth.success || !auth.user?.id) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }

  const user = await getUserWithRole(auth.user.id)
  if (!user) {
    return { error: NextResponse.json({ error: 'User not found' }, { status: 401 }) }
  }

  return { user }
}

/**
 * Admin 권한 필수
 */
export async function requireAdmin(request: NextRequest): Promise<AuthResult> {
  const result = await requireAuth(request)
  if (result.error) return result

  if (!isAdmin(result.user!.role)) {
    return { error: NextResponse.json({ error: 'Forbidden: Admin required' }, { status: 403 }) }
  }

  return result
}

/**
 * Teacher 권한 필수 (Admin도 가능)
 */
export async function requireTeacher(request: NextRequest): Promise<AuthResult> {
  const result = await requireAuth(request)
  if (result.error) return result

  if (!isTeacher(result.user!.role)) {
    return { error: NextResponse.json({ error: 'Forbidden: Teacher required' }, { status: 403 }) }
  }

  return result
}

/**
 * 특정 그룹에 대한 접근 권한 확인 (Admin 또는 해당 그룹의 Teacher)
 */
export async function requireGroupAccess(
  request: NextRequest,
  groupId: string
): Promise<AuthResult> {
  const result = await requireAuth(request)
  if (result.error) return result

  const hasAccess = await hasGroupAccess(result.user!.id, groupId)
  if (!hasAccess) {
    return { error: NextResponse.json({ error: 'Forbidden: No access to this group' }, { status: 403 }) }
  }

  return result
}

/**
 * 학생 세션에 대한 접근 권한 확인
 */
export async function requireStudentAccess(
  request: NextRequest,
  studentId: string
): Promise<AuthResult> {
  const result = await requireAuth(request)
  if (result.error) return result

  const hasAccess = await canAccessStudentSession(result.user!.id, studentId)
  if (!hasAccess) {
    return { error: NextResponse.json({ error: 'Forbidden: No access to this student' }, { status: 403 }) }
  }

  return result
}

/**
 * 세션 접근 권한 확인 (소유자 또는 권한 있는 Teacher/Admin)
 * Time-management API에서 사용
 *
 * @returns targetUserId - 세션 소유자의 userId (데이터 조회/저장에 사용)
 */
export async function requireSessionAccess(
  request: NextRequest,
  sessionId: string
): Promise<SessionAuthResult> {
  const result = await requireAuth(request)
  if (result.error) return result

  // 세션 조회
  const session = await prisma.timeManagementSession.findUnique({
    where: { id: sessionId }
  })

  if (!session) {
    return { error: NextResponse.json({ error: 'Session not found' }, { status: 404 }) }
  }

  // 1. 세션 소유자인 경우 (학생 본인)
  if (session.userId === result.user!.id) {
    return { ...result, targetUserId: result.user!.id }
  }

  // 2. Teacher/Admin이 학생 세션에 접근하는 경우
  const hasAccess = await canAccessStudentSession(result.user!.id, session.userId)
  if (hasAccess) {
    return { ...result, targetUserId: session.userId }  // 학생의 userId 반환
  }

  return { error: NextResponse.json({ error: 'Forbidden: No access to this session' }, { status: 403 }) }
}
