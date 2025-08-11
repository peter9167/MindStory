// Camp 유저 진로 분석 데이터 저장/수정 API

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { validateAnalysisFields, hasAnalysisData } from '@/lib/validators/analysis-fields';
import { isCampUser, checkResultOwnership } from '@/lib/career-personality-camp';
import { CareerPersonalityAnalysisInput, ApiResponse, CampApiErrorCode } from '@/types/career-personality-camp';

/**
 * 진로 분석 데이터 저장/수정 API
 * PUT /api/career-personality/camp/analysis/{resultId}
 */
export async function PUT(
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
    
    // 4. 결과 소유권 확인
    const hasOwnership = await checkResultOwnership(userId, resultId);
    if (!hasOwnership) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.UNAUTHORIZED_ACCESS,
          message: '해당 결과에 접근할 권한이 없습니다.'
        }
      } as ApiResponse, { status: 403 });
    }
    
    // 5. 요청 데이터 파싱
    let requestData: CareerPersonalityAnalysisInput;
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
    
    // 6. 데이터 유효성 검사
    const validation = validateAnalysisFields(requestData);
    if (!validation.isValid) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: '입력 데이터가 유효하지 않습니다.',
          details: {
            errors: validation.errors
          }
        }
      } as ApiResponse, { status: 422 });
    }
    
    // 7. 분석 데이터 존재 확인
    if (!hasAnalysisData(requestData)) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.INSUFFICIENT_DATA,
          message: '최소 한 개의 분석 필드는 입력해야 합니다.'
        }
      } as ApiResponse, { status: 422 });
    }
    
    // 8. CareerPersonalityAnalysis 업데이트
    const updatedAnalysis = await prisma.careerPersonalityAnalysis.update({
      where: {
        careerResultId: resultId
      },
      data: {
        majorField: requestData.majorField || null,
        majorDepartment: requestData.majorDepartment || null,
        suitableJob: requestData.suitableJob || null,
        personalityTraits: requestData.personalityTraits || null,
        workTraits: requestData.workTraits || null,
        learningPreference: requestData.learningPreference || null,
        comprehensiveProfile: requestData.comprehensiveProfile || null,
        updatedAt: new Date()
      }
    });
    
    // 9. 성공 응답
    return NextResponse.json({
      success: true,
      data: {
        resultId,
        analysis: {
          majorField: updatedAnalysis.majorField,
          majorDepartment: updatedAnalysis.majorDepartment,
          suitableJob: updatedAnalysis.suitableJob,
          personalityTraits: updatedAnalysis.personalityTraits,
          workTraits: updatedAnalysis.workTraits,
          learningPreference: updatedAnalysis.learningPreference,
          comprehensiveProfile: updatedAnalysis.comprehensiveProfile
        },
        updatedAt: updatedAnalysis.updatedAt.toISOString()
      }
    } as ApiResponse, { status: 200 });
    
  } catch (error) {
    console.error('분석 데이터 저장 API 오류:', error);
    
    // Prisma 에러 처리
    if (error && typeof error === 'object' && 'code' in error) {
      if ((error as { code: string }).code === 'P2025') {
        return NextResponse.json({
          success: false,
          error: {
            code: CampApiErrorCode.ANALYSIS_NOT_FOUND,
            message: '분석 데이터를 찾을 수 없습니다.'
          }
        } as ApiResponse, { status: 404 });
      }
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