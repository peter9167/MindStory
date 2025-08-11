// Camp 유저 종합 프로파일 생성 API

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';
import { generateComprehensiveProfile, hasMinimumDataForProfile } from '@/lib/profile-generator';
import { isCampUser, checkResultOwnership } from '@/lib/career-personality-camp';
import { ApiResponse, CampApiErrorCode } from '@/types/career-personality-camp';

/**
 * 종합 프로파일 생성 API
 * POST /api/career-personality/camp/generate-profile/{resultId}
 */
export async function POST(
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
    
    // 5. CareerPersonalityAnalysis 데이터 조회
    const analysisData = await prisma.careerPersonalityAnalysis.findUnique({
      where: {
        careerResultId: resultId
      }
    });
    
    if (!analysisData) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.ANALYSIS_NOT_FOUND,
          message: '분석 데이터를 찾을 수 없습니다.'
        }
      } as ApiResponse, { status: 404 });
    }
    
    // 6. 프로파일 생성에 필요한 최소 데이터 확인
    if (!hasMinimumDataForProfile(analysisData)) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.INSUFFICIENT_DATA,
          message: '프로파일 생성에 필요한 최소 데이터가 부족합니다. 최소 2개 이상의 분석 필드를 입력해주세요.'
        }
      } as ApiResponse, { status: 422 });
    }
    
    // 7. 종합 프로파일 생성
    const comprehensiveProfile = generateComprehensiveProfile({
      majorField: analysisData.majorField,
      majorDepartment: analysisData.majorDepartment,
      suitableJob: analysisData.suitableJob,
      personalityTraits: analysisData.personalityTraits,
      workTraits: analysisData.workTraits,
      learningPreference: analysisData.learningPreference
    });
    
    if (!comprehensiveProfile) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.PROFILE_GENERATION_ERROR,
          message: '종합 프로파일 생성에 실패했습니다.'
        }
      } as ApiResponse, { status: 500 });
    }
    
    // 8. comprehensiveProfile 필드 업데이트
    const updatedAnalysis = await prisma.careerPersonalityAnalysis.update({
      where: {
        careerResultId: resultId
      },
      data: {
        comprehensiveProfile,
        updatedAt: new Date()
      }
    });
    
    // 9. 성공 응답
    return NextResponse.json({
      success: true,
      data: {
        resultId,
        comprehensiveProfile: updatedAnalysis.comprehensiveProfile,
        updatedAt: updatedAnalysis.updatedAt.toISOString()
      }
    } as ApiResponse, { status: 200 });
    
  } catch (error) {
    console.error('종합 프로파일 생성 API 오류:', error);
    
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