import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken, extractTokenFromHeader } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = request.headers.get('authorization')
    let token = extractTokenFromHeader(authHeader)

    // 헤더에 토큰이 없으면 쿠키에서 확인
    if (!token) {
      token = request.cookies.get('access_token')?.value || null
    }

    if (!token) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '인증 토큰이 필요합니다' } },
        { status: 401 }
      )
    }

    // JWT 토큰 검증
    const payload = verifyToken(token)
    if (!payload || payload.type !== 'access') {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '유효하지 않은 토큰입니다' } },
        { status: 401 }
      )
    }

    // 사용자 정보 조회
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        name: true,
        profileImgUrl: true,
        school: true,
        grade: true,
        address: true,
        phoneNumber: true,
        oauthProvider: true,
        userType: true,
        role: true,
        profileCompleted: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: '사용자를 찾을 수 없습니다' } },
        { status: 404 }
      )
    }

    return NextResponse.json(user)

  } catch (error) {
    console.error('사용자 정보 조회 실패:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_SERVER_ERROR', 
          message: '사용자 정보 조회에 실패했습니다' 
        } 
      },
      { status: 500 }
    )
  }
}