// Camp 유저 진로성격 비즈니스 로직

import { prisma } from '@/lib/prisma';
import { RiasecScoresInput, CareerPersonalityCompleteData } from '@/types/career-personality-camp';
import { calculateTotalScores, calculateCareerCode } from '@/lib/riasec-calculator';

/**
 * Camp 유저 여부 확인
 * @param userId 사용자 ID
 * @returns Camp 유저이면 true
 */
export async function isCampUser(userId: string): Promise<boolean> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { userType: true }
    });
    
    return user?.userType === 'camp';
  } catch (error) {
    console.error('사용자 타입 확인 중 오류:', error);
    return false;
  }
}

/**
 * RIASEC 점수를 저장하고 진로코드를 계산
 * @param userId 사용자 ID
 * @param scoresInput RIASEC 점수 입력 데이터
 * @returns 생성된 결과 데이터
 */
export async function saveRiasecScores(
  userId: string,
  scoresInput: RiasecScoresInput
): Promise<{
  resultId: number;
  careerCode: string;
  scores: {
    personality: typeof scoresInput.personality;
    ability: typeof scoresInput.ability;
    total: ReturnType<typeof calculateTotalScores>;
  };
  createdAt: Date;
}> {
  try {
    // 트랜잭션으로 처리
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. 평균 점수 및 진로코드 계산
      const totalScores = calculateTotalScores(scoresInput.personality, scoresInput.ability);
      const careerCode = calculateCareerCode(totalScores);
      
      // 2. CareerPersonalityResult 생성
      const careerResult = await tx.careerPersonalityResult.create({
        data: {
          userId,
          recommendedCareerCode: careerCode,
          inputMethod: 'direct',
          summary: null
        }
      });
      
      // 3. CareerPersonalityResultDetail 생성
      await tx.careerPersonalityResultDetail.create({
        data: {
          resultId: careerResult.id,
          rPersonalityScore: scoresInput.personality.R,
          rAbilityScore: scoresInput.ability.R,
          rTotalScore: Math.round(totalScores.R),
          iPersonalityScore: scoresInput.personality.I,
          iAbilityScore: scoresInput.ability.I,
          iTotalScore: Math.round(totalScores.I),
          aPersonalityScore: scoresInput.personality.A,
          aAbilityScore: scoresInput.ability.A,
          aTotalScore: Math.round(totalScores.A),
          sPersonalityScore: scoresInput.personality.S,
          sAbilityScore: scoresInput.ability.S,
          sTotalScore: Math.round(totalScores.S),
          ePersonalityScore: scoresInput.personality.E,
          eAbilityScore: scoresInput.ability.E,
          eTotalScore: Math.round(totalScores.E),
          cPersonalityScore: scoresInput.personality.C,
          cAbilityScore: scoresInput.ability.C,
          cTotalScore: Math.round(totalScores.C)
        }
      });
      
      // 4. CareerPersonalityAnalysis 빈 레코드 생성
      await tx.careerPersonalityAnalysis.create({
        data: {
          careerResultId: careerResult.id,
          majorField: null,
          majorDepartment: null,
          suitableJob: null,
          personalityTraits: null,
          workTraits: null,
          learningPreference: null,
          comprehensiveProfile: null
        }
      });
      
      return {
        resultId: Number(careerResult.id),
        careerCode,
        scores: {
          personality: scoresInput.personality,
          ability: scoresInput.ability,
          total: totalScores
        },
        createdAt: careerResult.createdAt
      };
    });
    
    return result;
  } catch (error) {
    console.error('RIASEC 점수 저장 중 오류:', error);
    throw new Error('RIASEC 점수 저장에 실패했습니다.');
  }
}

/**
 * 사용자의 결과 소유권 확인
 * @param userId 사용자 ID
 * @param resultId 결과 ID
 * @returns 소유권이 있으면 true
 */
export async function checkResultOwnership(userId: string, resultId: number): Promise<boolean> {
  try {
    const result = await prisma.careerPersonalityResult.findFirst({
      where: {
        id: resultId,
        userId,
        inputMethod: 'direct'
      }
    });
    
    return !!result;
  } catch (error) {
    console.error('결과 소유권 확인 중 오류:', error);
    return false;
  }
}

/**
 * 사용자의 최신 진로성격 데이터 조회
 * @param userId 사용자 ID
 * @param latest 최신 데이터만 조회할지 여부
 * @returns 완전한 진로성격 데이터 또는 null
 */
export async function getCompleteCareerPersonalityData(
  userId: string,
  _latest: boolean = true
): Promise<CareerPersonalityCompleteData | null> {
  try {
    const whereClause = {
      userId,
      inputMethod: 'direct' as const
    };
    
    const result = await prisma.careerPersonalityResult.findFirst({
      where: whereClause,
      include: {
        careerPersonalityResultDetails: true,
        careerPersonalityAnalysis: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    if (!result || !result.careerPersonalityResultDetails[0]) {
      return null;
    }
    
    const detail = result.careerPersonalityResultDetails[0];
    const analysis = result.careerPersonalityAnalysis;
    
    return {
      resultId: Number(result.id),
      userId: result.userId,
      careerCode: result.recommendedCareerCode || '',
      inputMethod: 'direct',
      scores: {
        personality: {
          R: detail.rPersonalityScore,
          I: detail.iPersonalityScore,
          A: detail.aPersonalityScore,
          S: detail.sPersonalityScore,
          E: detail.ePersonalityScore,
          C: detail.cPersonalityScore
        },
        ability: {
          R: detail.rAbilityScore,
          I: detail.iAbilityScore,
          A: detail.aAbilityScore,
          S: detail.sAbilityScore,
          E: detail.eAbilityScore,
          C: detail.cAbilityScore
        },
        total: {
          R: detail.rTotalScore,
          I: detail.iTotalScore,
          A: detail.aTotalScore,
          S: detail.sTotalScore,
          E: detail.eTotalScore,
          C: detail.cTotalScore
        }
      },
      analysis: analysis ? {
        majorField: analysis.majorField,
        majorDepartment: analysis.majorDepartment,
        suitableJob: analysis.suitableJob,
        personalityTraits: analysis.personalityTraits,
        workTraits: analysis.workTraits,
        learningPreference: analysis.learningPreference,
        comprehensiveProfile: analysis.comprehensiveProfile
      } : undefined,
      createdAt: result.createdAt.toISOString(),
      updatedAt: result.updatedAt.toISOString()
    };
  } catch (error) {
    console.error('완전한 진로성격 데이터 조회 중 오류:', error);
    return null;
  }
}

/**
 * 진로성격 데이터 삭제
 * @param userId 사용자 ID  
 * @param resultId 결과 ID
 * @returns 삭제 성공 여부
 */
export async function deleteCareerPersonalityData(userId: string, resultId: number): Promise<boolean> {
  try {
    // 소유권 확인
    const hasOwnership = await checkResultOwnership(userId, resultId);
    if (!hasOwnership) {
      return false;
    }
    
    // Cascade 삭제 (ResultDetail과 Analysis는 자동 삭제됨)
    await prisma.careerPersonalityResult.delete({
      where: { id: resultId }
    });
    
    return true;
  } catch (error) {
    console.error('진로성격 데이터 삭제 중 오류:', error);
    return false;
  }
}