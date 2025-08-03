import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken, extractTokenFromHeader } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = request.headers.get('authorization')
    let accessToken = extractTokenFromHeader(authHeader)
    
    // 헤더에 토큰이 없으면 쿠키에서 확인
    if (!accessToken) {
      accessToken = request.cookies.get('access_token')?.value || null
    }

    // Refresh token도 가져오기
    const refreshToken = request.cookies.get('refresh_token')?.value

    if (accessToken) {
      // JWT 토큰 검증
      const payload = verifyToken(accessToken)
      
      if (payload && payload.type === 'access') {
        // 해당 사용자의 모든 refresh token 삭제
        await prisma.refreshToken.deleteMany({
          where: { userId: payload.userId }
        })
      }
    } else if (refreshToken) {
      // Access token이 없지만 refresh token이 있는 경우
      const payload = verifyToken(refreshToken)
      
      if (payload && payload.type === 'refresh') {
        await prisma.refreshToken.deleteMany({
          where: { userId: payload.userId }
        })
      }
    }

    // 쿠키 삭제
    const response = NextResponse.json({
      message: '로그아웃되었습니다'
    })

    response.cookies.delete('access_token')
    response.cookies.delete('refresh_token')

    return response

  } catch (error) {
    console.error('로그아웃 실패:', error)
    
    // 에러가 발생해도 쿠키는 삭제
    const response = NextResponse.json({
      message: '로그아웃되었습니다'
    })

    response.cookies.delete('access_token')
    response.cookies.delete('refresh_token')

    return response
  }
}