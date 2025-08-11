// Camp 유저 RIASEC 점수 저장 API

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { validateRiasecScoresInput, hasMeaningfulData } from '@/lib/validators/riasec-scores';
import { isCampUser, saveRiasecScores } from '@/lib/career-personality-camp';
import { RiasecScoresInput, ApiResponse, CampApiErrorCode } from '@/types/career-personality-camp';

/**
 * RIASEC 점수 저장 API
 * POST /api/career-personality/camp/riasec-scores
 */
export async function POST(request: NextRequest) {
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
    
    // 3. 요청 데이터 파싱
    let requestData: RiasecScoresInput;
    try {
      requestData = await request.json();
    } catch {
      return NextResponse.json({
        success: false,
        error: {
          code: 'INVALID_JSON',
          message: '잘못된 JSON 형식입니다.'
        }
      } as ApiResponse, { status: 400 });
    }
    
    // 4. 데이터 유효성 검사
    const validation = validateRiasecScoresInput(requestData);
    if (!validation.isValid) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.RIASEC_VALIDATION_ERROR,
          message: '입력 데이터가 유효하지 않습니다.',
          details: {
            errors: validation.errors
          }
        }
      } as ApiResponse, { status: 422 });
    }
    
    // 5. 의미 있는 데이터 확인
    if (!hasMeaningfulData(requestData)) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.INSUFFICIENT_DATA,
          message: '모든 점수가 0입니다. 의미 있는 점수를 입력해주세요.'
        }
      } as ApiResponse, { status: 422 });
    }
    
    // 6. RIASEC 점수 저장
    const result = await saveRiasecScores(userId, requestData);
    
    // 7. 성공 응답
    return NextResponse.json({
      success: true,
      data: {
        resultId: result.resultId,
        careerCode: result.careerCode,
        scores: result.scores,
        createdAt: result.createdAt.toISOString()
      }
    } as ApiResponse, { status: 201 });
    
  } catch (error) {
    console.error('RIASEC 점수 저장 API 오류:', error);
    
    // 에러 타입별 처리
    if (error instanceof Error) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: error.message || '서버 내부 오류가 발생했습니다.'
        }
      } as ApiResponse, { status: 500 });
    }
    
    return NextResponse.json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: '서버 내부 오류가 발생했습니다.'
      }
    } as ApiResponse, { status: 500 });
  }
}