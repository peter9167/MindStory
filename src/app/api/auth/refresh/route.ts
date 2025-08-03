import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken, generateAccessToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // 요청 본문에서 refresh token 추출
    const body = await request.json()
    let refreshToken = body.refreshToken
    
    // 본문에 토큰이 없으면 쿠키에서 확인
    if (!refreshToken) {
      refreshToken = request.cookies.get('refresh_token')?.value
    }

    if (!refreshToken) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Refresh 토큰이 필요합니다' } },
        { status: 401 }
      )
    }

    // JWT 토큰 검증
    const payload = verifyToken(refreshToken)
    if (!payload || payload.type !== 'refresh') {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '유효하지 않은 Refresh 토큰입니다' } },
        { status: 401 }
      )
    }

    // 데이터베이스에서 refresh token 확인
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true }
    })

    if (!storedToken) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '존재하지 않는 Refresh 토큰입니다' } },
        { status: 401 }
      )
    }

    // 토큰 만료 확인
    if (storedToken.expiresAt < new Date()) {
      // 만료된 토큰 삭제
      await prisma.refreshToken.delete({
        where: { id: storedToken.id }
      })
      
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: '만료된 Refresh 토큰입니다' } },
        { status: 401 }
      )
    }

    // 새로운 Access Token 생성
    const newAccessToken = generateAccessToken(storedToken.user)

    const response = NextResponse.json({
      accessToken: newAccessToken,
      refreshToken // 기존 refresh token 유지
    })

    // 쿠키도 업데이트
    response.cookies.set('access_token', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 // 1시간
    })

    return response

  } catch (error) {
    console.error('토큰 갱신 실패:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_SERVER_ERROR', 
          message: '토큰 갱신에 실패했습니다' 
        } 
      },
      { status: 500 }
    )
  }
}