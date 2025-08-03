import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyToken, extractTokenFromHeader } from '@/lib/auth'

export async function PATCH(request: NextRequest) {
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

    // 요청 본문 파싱
    const body = await request.json()
    const { school, grade, address, phoneNumber, userType } = body

    // 유효성 검사
    const errors: string[] = []
    
    if (school && typeof school !== 'string') {
      errors.push('학교명은 문자열이어야 합니다')
    }
    
    if (grade && typeof grade !== 'string') {
      errors.push('학년은 문자열이어야 합니다')
    }
    
    if (address && typeof address !== 'string') {
      errors.push('주소는 문자열이어야 합니다')
    }
    
    if (phoneNumber && typeof phoneNumber !== 'string') {
      errors.push('전화번호는 문자열이어야 합니다')
    }
    
    if (userType && !['general', 'camp'].includes(userType)) {
      errors.push('사용자 타입은 general 또는 camp이어야 합니다')
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: '유효성 검사 실패',
            details: errors
          } 
        },
        { status: 400 }
      )
    }

    // 업데이트할 데이터 준비
    const updateData: Record<string, string | boolean> = {}
    
    if (school !== undefined) updateData.school = school
    if (grade !== undefined) updateData.grade = grade
    if (address !== undefined) updateData.address = address
    if (phoneNumber !== undefined) updateData.phoneNumber = phoneNumber
    if (userType !== undefined) updateData.userType = userType

    // 모든 필수 정보가 입력되었는지 확인하여 profileCompleted 설정
    if (school && grade && address && phoneNumber && userType) {
      updateData.profileCompleted = true
    }

    // 사용자 정보 업데이트
    const updatedUser = await prisma.user.update({
      where: { id: payload.userId },
      data: updateData,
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
        profileCompleted: true,
        createdAt: true,
        updatedAt: true
      }
    })

    return NextResponse.json(updatedUser)

  } catch (error: unknown) {
    console.error('프로필 업데이트 실패:', error)
    
    // Prisma 에러 처리
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: '사용자를 찾을 수 없습니다' } },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_SERVER_ERROR', 
          message: '프로필 업데이트에 실패했습니다' 
        } 
      },
      { status: 500 }
    )
  }
}