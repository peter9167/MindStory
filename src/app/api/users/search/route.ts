import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireTeacher } from '@/lib/api-auth'

/**
 * GET /api/users/search
 * 이메일로 사용자 검색 (Teacher/Admin용)
 */
export async function GET(request: NextRequest) {
  const authResult = await requireTeacher(request)
  if (authResult.error) return authResult.error

  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    if (!email || email.trim().length < 3) {
      return NextResponse.json(
        { error: 'Email parameter is required (minimum 3 characters)' },
        { status: 400 }
      )
    }

    const users = await prisma.user.findMany({
      where: {
        email: {
          contains: email.trim().toLowerCase(),
          mode: 'insensitive'
        },
        role: 'normal' // 일반 사용자만 검색 (teacher, admin 제외)
      },
      select: {
        id: true,
        email: true,
        name: true,
        school: true,
        grade: true
      },
      take: 10, // 최대 10명
      orderBy: { email: 'asc' }
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('Error searching users:', error)
    return NextResponse.json({ error: 'Failed to search users' }, { status: 500 })
  }
}
