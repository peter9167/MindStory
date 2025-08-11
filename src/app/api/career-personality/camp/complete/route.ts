// Camp 유저 완전한 진로성격 데이터 조회 API

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { isCampUser, getCompleteCareerPersonalityData } from '@/lib/career-personality-camp';
import { ApiResponse, CampApiErrorCode } from '@/types/career-personality-camp';

/**
 * 완전한 진로성격 데이터 조회 API
 * GET /api/career-personality/camp/complete
 */
export async function GET(request: NextRequest) {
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
    
    // 3. Query 파라미터 처리
    const { searchParams } = new URL(request.url);
    const latest = searchParams.get('latest') !== 'false'; // 기본값: true
    
    // 4. 완전한 진로성격 데이터 조회
    const completeData = await getCompleteCareerPersonalityData(userId, latest);
    
    if (!completeData) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.RESULT_NOT_FOUND,
          message: '진로성격 데이터를 찾을 수 없습니다. 먼저 RIASEC 점수를 입력해주세요.'
        }
      } as ApiResponse, { status: 404 });
    }
    
    // 5. 성공 응답
    return NextResponse.json({
      success: true,
      data: completeData
    } as ApiResponse, { status: 200 });
    
  } catch (error) {
    console.error('완전한 데이터 조회 API 오류:', error);
    
    return NextResponse.json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '서버 내부 오류가 발생했습니다.'
      }
    } as ApiResponse, { status: 500 });
  }
}