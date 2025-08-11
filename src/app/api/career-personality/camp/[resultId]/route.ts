// Camp 유저 진로성격 데이터 삭제 API

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { isCampUser, deleteCareerPersonalityData } from '@/lib/career-personality-camp';
import { ApiResponse, CampApiErrorCode } from '@/types/career-personality-camp';

/**
 * 진로성격 데이터 삭제 API
 * DELETE /api/career-personality/camp/{resultId}
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ resultId: string }> }
) {
  try {
    // 1. 인증 확인
    const token = request.cookies.get('access_token')?.value || 
                  request.headers.get('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: '로그인이 필요합니다.'
        }
      } as ApiResponse, { status: 401 });
    }
    
    // JWT 토큰 검증
    let userId: string;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      userId = decoded.userId;
    } catch {
      return NextResponse.json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: '유효하지 않은 토큰입니다.'
        }
      } as ApiResponse, { status: 401 });
    }
    
    // 2. Camp 유저 여부 확인
    const isCamp = await isCampUser(userId);
    if (!isCamp) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.CAMP_USER_ONLY,
          message: 'Camp 유저만 이 기능을 사용할 수 있습니다.'
        }
      } as ApiResponse, { status: 403 });
    }
    
    // 3. resultId 파라미터 검증
    const { resultId: resultIdParam } = await params;
    const resultId = parseInt(resultIdParam);
    if (isNaN(resultId)) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'INVALID_PARAMETER',
          message: '잘못된 결과 ID입니다.'
        }
      } as ApiResponse, { status: 400 });
    }
    
    // 4. 진로성격 데이터 삭제
    const deleteSuccess = await deleteCareerPersonalityData(userId, resultId);
    
    if (!deleteSuccess) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.UNAUTHORIZED_ACCESS,
          message: '해당 결과에 접근할 권한이 없거나 데이터를 찾을 수 없습니다.'
        }
      } as ApiResponse, { status: 403 });
    }
    
    // 5. 성공 응답
    return NextResponse.json({
      success: true,
      message: '진로성격 데이터가 성공적으로 삭제되었습니다.'
    } as ApiResponse, { status: 200 });
    
  } catch (error) {
    console.error('진로성격 데이터 삭제 API 오류:', error);
    
    return NextResponse.json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '서버 내부 오류가 발생했습니다.'
      }
    } as ApiResponse, { status: 500 });
  }
}