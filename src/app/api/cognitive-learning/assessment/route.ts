import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  saveCognitiveAssessmentSchema,
  type AbilityScores,
} from '@/lib/validations/cognitive-assessment';
import { cognitiveQuestions, styleQuestions, type LearningStyleKey, type AbilityKey } from '@/lib/data/cognitive-questions';

// GET: 검사 결과 조회
export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;

    if (!token) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: '유효하지 않은 토큰입니다' }, { status: 401 });
    }

    const assessment = await prisma.cognitiveLearningAssessment.findUnique({
      where: { userId: payload.userId },
    });

    if (!assessment) {
      return NextResponse.json({ assessment: null }, { status: 200 });
    }

    return NextResponse.json({
      assessment: {
        id: assessment.id,
        userId: assessment.userId,
        userName: assessment.userName,
        userSchool: assessment.userSchool,
        abilityScores: {
          vocabulary: assessment.vocabulary,
          comprehension: assessment.comprehension,
          perceptualRepresentation: assessment.perceptualRepresentation,
          numeracy: assessment.numeracy,
          spatialPerception: assessment.spatialPerception,
          spatialReasoning: assessment.spatialReasoning,
          academicAttitude: assessment.academicAttitude,
        },
        learningStyle: assessment.learningStyle,
        answers: assessment.answers,
        createdAt: assessment.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('GET /api/cognitive-learning/assessment error:', error);
    return NextResponse.json(
      { error: '검사 결과를 가져오는데 실패했습니다' },
      { status: 500 }
    );
  }
}

// POST: 검사 저장
export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;

    if (!token) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: '유효하지 않은 토큰입니다' }, { status: 401 });
    }

    const body = await req.json();
    const validatedData = saveCognitiveAssessmentSchema.parse(body);

    // 점수 계산
    const abilityScores = calculateAbilityScores(validatedData.answers);
    const learningStyle = calculateDominantStyle(validatedData.answers);

    // Upsert 패턴으로 저장
    const assessment = await prisma.cognitiveLearningAssessment.upsert({
      where: { userId: payload.userId },
      update: {
        userName: validatedData.userName,
        userSchool: validatedData.userSchool,
        vocabulary: abilityScores.vocabulary,
        comprehension: abilityScores.comprehension,
        perceptualRepresentation: abilityScores.perceptualRepresentation,
        numeracy: abilityScores.numeracy,
        spatialPerception: abilityScores.spatialPerception,
        spatialReasoning: abilityScores.spatialReasoning,
        academicAttitude: abilityScores.academicAttitude,
        learningStyle,
        answers: validatedData.answers,
      },
      create: {
        userId: payload.userId,
        userName: validatedData.userName,
        userSchool: validatedData.userSchool,
        vocabulary: abilityScores.vocabulary,
        comprehension: abilityScores.comprehension,
        perceptualRepresentation: abilityScores.perceptualRepresentation,
        numeracy: abilityScores.numeracy,
        spatialPerception: abilityScores.spatialPerception,
        spatialReasoning: abilityScores.spatialReasoning,
        academicAttitude: abilityScores.academicAttitude,
        learningStyle,
        answers: validatedData.answers,
      },
    });

    return NextResponse.json({
      assessment: {
        id: assessment.id,
        userId: assessment.userId,
        userName: assessment.userName,
        userSchool: assessment.userSchool,
        abilityScores: {
          vocabulary: assessment.vocabulary,
          comprehension: assessment.comprehension,
          perceptualRepresentation: assessment.perceptualRepresentation,
          numeracy: assessment.numeracy,
          spatialPerception: assessment.spatialPerception,
          spatialReasoning: assessment.spatialReasoning,
          academicAttitude: assessment.academicAttitude,
        },
        learningStyle: assessment.learningStyle,
        answers: assessment.answers,
        createdAt: assessment.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error('POST /api/cognitive-learning/assessment error:', error);
    return NextResponse.json(
      { error: '검사 저장에 실패했습니다' },
      { status: 500 }
    );
  }
}

// 인지능력별 점수 계산 (각 능력당 최대 72점)
function calculateAbilityScores(answers: number[]): AbilityScores {
  const scores: Record<AbilityKey, number> = {
    vocabulary: 0,
    comprehension: 0,
    perceptualRepresentation: 0,
    numeracy: 0,
    spatialPerception: 0,
    spatialReasoning: 0,
    academicAttitude: 0,
  };

  cognitiveQuestions.forEach((q, index) => {
    let score = answers[index];

    // 역채점 처리
    if (q.reverse) {
      score = 5 - score; // 1→4, 2→3, 3→2, 4→1
    }

    // 3점 스케일로 변환 (1-4 → 3-12점 범위)
    scores[q.ability] += score * 3;
  });

  return scores;
}

// 학습유형 결정
function calculateDominantStyle(answers: number[]): LearningStyleKey {
  const styleScores: Record<LearningStyleKey, number> = {
    협동형: 0,
    순차형: 0,
    직관형: 0,
    감성형: 0,
    잠재형: 0,
    통합형: 0,
  };

  // 각 유형별로 해당 문항 점수 계산
  Object.entries(styleQuestions).forEach(([style, questionIds]) => {
    let total = 0;
    let count = 0;

    questionIds.forEach((qId) => {
      const q = cognitiveQuestions.find((q) => q.id === qId);
      if (q) {
        const answerIndex = qId - 1; // id는 1-based, array는 0-based
        let score = answers[answerIndex];

        // 역채점 처리
        if (q.reverse) {
          score = 5 - score;
        }

        total += score;
        count++;
      }
    });

    // 평균을 백분율로 변환 (1-4점 → 0-100%)
    styleScores[style as LearningStyleKey] = count > 0 ? Math.round(((total / (count * 4)) * 100)) : 0;
  });

  // 통합형을 제외한 최고 점수 찾기
  let maxStyle: LearningStyleKey = '통합형';
  let maxScore = 0;

  (Object.entries(styleScores) as [LearningStyleKey, number][]).forEach(([style, score]) => {
    if (style !== '통합형' && score > maxScore) {
      maxScore = score;
      maxStyle = style;
    }
  });

  // 점수 편차가 작으면 통합형
  const nonIntegratedScores = Object.entries(styleScores)
    .filter(([style]) => style !== '통합형')
    .map(([_, score]) => score);

  const avg = nonIntegratedScores.reduce((a, b) => a + b, 0) / nonIntegratedScores.length;
  const variance =
    nonIntegratedScores.reduce((acc, s) => acc + Math.pow(s - avg, 2), 0) / nonIntegratedScores.length;

  if (variance < 100) {
    return '통합형';
  }

  return maxStyle;
}
