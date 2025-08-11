// AI 종합 프로파일 생성 API

import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { isCampUser } from '@/lib/career-personality-camp';
import { ApiResponse, CampApiErrorCode } from '@/types/career-personality-camp';
import { generateAIComprehensiveProfile } from '@/lib/ai-profile-generator';

const prisma = new PrismaClient();

/**
 * AI 종합 프로파일 생성 API
 * POST /api/career-personality/camp/ai-profile/{resultId}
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
          message: 'resultId가 유효하지 않습니다.'
        }
      } as ApiResponse, { status: 400 });
    }
    
    // 4. 소유권 확인
    const result = await prisma.careerPersonalityResult.findFirst({
      where: {
        id: resultId,
        userId
      }
    });
    
    if (!result) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.RESULT_NOT_FOUND,
          message: '결과를 찾을 수 없거나 접근 권한이 없습니다.'
        }
      } as ApiResponse, { status: 404 });
    }
    
    // 5. 분석 데이터 조회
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
          message: '분석 데이터를 찾을 수 없습니다. 먼저 분석 데이터를 입력해주세요.'
        }
      } as ApiResponse, { status: 404 });
    }
    
    // 6. AI 프로파일 생성에 필요한 데이터 검증
    const requiredFields = [
      'majorField', 'majorDepartment', 'suitableJob',
      'personalityTraits', 'workTraits', 'learningPreference'
    ];
    
    const missingFields = requiredFields.filter(field => 
      !analysisData[field as keyof typeof analysisData] || 
      String(analysisData[field as keyof typeof analysisData]).trim() === ''
    );
    
    if (missingFields.length > 0) {
      return NextResponse.json({
        success: false,
        error: {
          code: CampApiErrorCode.INSUFFICIENT_DATA,
          message: `다음 필드들을 먼저 입력해주세요: ${missingFields.join(', ')}`
        }
      } as ApiResponse, { status: 422 });
    }
    
    // 7. AI 프로파일 생성
    const aiProfileInput = {
      careerCode: result.recommendedCareerCode || '',
      analysisData: {
        majorField: analysisData.majorField!,
        majorDepartment: analysisData.majorDepartment!,
        suitableJob: analysisData.suitableJob!,
        personalityTraits: analysisData.personalityTraits!,
        workTraits: analysisData.workTraits!,
        learningPreference: analysisData.learningPreference!
      }
    };
    
    const comprehensiveProfile = await generateAIComprehensiveProfile(aiProfileInput);
    
    // 8. DB에 저장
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
    console.error('AI 종합 프로파일 생성 API 오류:', error);
    
    return NextResponse.json({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'AI 프로파일 생성 중 오류가 발생했습니다.'
      }
    } as ApiResponse, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}