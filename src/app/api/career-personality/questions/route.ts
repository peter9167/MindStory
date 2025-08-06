import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isValidHollandCode, isValidQuestionType, countQuestionsByHollandCode, countQuestionsByType } from '@/lib/career-personality-utils';

export async function GET(request: NextRequest) {
  console.log('🔍 질문 조회 API 호출됨');
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const hollandCode = searchParams.get('hollandCode');
    const active = searchParams.get('active');
    console.log('📝 쿼리 파라미터:', { type, hollandCode, active });

    // 쿼리 파라미터 유효성 검사
    if (type && !isValidQuestionType(type)) {
      return NextResponse.json(
        { error: { code: 'INVALID_QUESTION_TYPE', message: '잘못된 질문 타입입니다' } },
        { status: 400 }
      );
    }

    if (hollandCode && !isValidHollandCode(hollandCode)) {
      return NextResponse.json(
        { error: { code: 'INVALID_HOLLAND_CODE', message: '잘못된 Holland 코드입니다' } },
        { status: 400 }
      );
    }

    // 필터 조건 구성
    const where: Record<string, unknown> = {};
    
    if (type) {
      where.questionType = type;
    }
    
    if (hollandCode) {
      where.hollandCode = hollandCode;
    }
    
    if (active !== null) {
      where.isActive = active === 'true';
    } else {
      // 기본값: 활성화된 질문만 조회
      where.isActive = true;
    }

    // 질문 조회 (테스트용으로 10개만)
    console.log('🔍 Prisma 쿼리 시작, where 조건:', where);
    const questions = await prisma.careerPersonalityQuestion.findMany({
      where,
      orderBy: [
        { hollandCode: 'asc' },
        { questionType: 'asc' },
        { id: 'asc' },
      ],
      take: 10, // 테스트용으로 10개만 제한
    });
    console.log('✅ Prisma 쿼리 성공, 조회된 질문 수:', questions.length);

    // 기본 샘플 질문이 없으면 생성
    if (questions.length === 0 && Object.keys(where).length <= 1) {
      await createSampleQuestions();
      
      // 다시 조회
      const newQuestions = await prisma.careerPersonalityQuestion.findMany({
        where,
        orderBy: [
          { hollandCode: 'asc' },
          { questionType: 'asc' },
          { id: 'asc' },
        ],
      });

      const byHollandCode = countQuestionsByHollandCode(newQuestions);
      const byType = countQuestionsByType(newQuestions);

      return NextResponse.json({
        questions: newQuestions,
        total: newQuestions.length,
        byType,
        byHollandCode,
      });
    }

    // 통계 계산
    console.log('📊 통계 계산 시작');
    const byHollandCode = countQuestionsByHollandCode(questions);
    const byType = countQuestionsByType(questions);
    console.log('📊 통계 계산 완료:', { byType, byHollandCode });

    return NextResponse.json({
      questions: questions.map(q => ({
        ...q,
        id: Number(q.id), // BigInt를 number로 변환
      })),
      total: questions.length,
      byType,
      byHollandCode,
    });
  } catch (error) {
    console.error('진로성격 질문 조회 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}

// 샘플 질문 생성 함수
async function createSampleQuestions() {
  const sampleQuestions = [
    // R (현실형) - 성격 질문
    { questionText: '기계를 만지거나 수리하는 일을 좋아한다', questionType: 'personality', hollandCode: 'R' },
    { questionText: '손으로 무언가를 만드는 일을 즐긴다', questionType: 'personality', hollandCode: 'R' },
    { questionText: '실용적이고 현실적인 해결책을 선호한다', questionType: 'personality', hollandCode: 'R' },
    { questionText: '체계적이고 규칙적인 업무를 좋아한다', questionType: 'personality', hollandCode: 'R' },
    { questionText: '야외활동이나 신체활동을 즐긴다', questionType: 'personality', hollandCode: 'R' },
    
    // R (현실형) - 능력 질문
    { questionText: '기계나 도구를 잘 다룰 수 있다', questionType: 'ability', hollandCode: 'R' },
    { questionText: '손재주가 뛰어나다', questionType: 'ability', hollandCode: 'R' },
    { questionText: '물건을 분해하고 조립하는 것을 잘한다', questionType: 'ability', hollandCode: 'R' },
    { questionText: '실무적인 문제해결 능력이 뛰어나다', questionType: 'ability', hollandCode: 'R' },
    { questionText: '체력이 좋고 신체 활동을 잘한다', questionType: 'ability', hollandCode: 'R' },

    // I (탐구형) - 성격 질문
    { questionText: '새로운 지식을 탐구하는 것을 좋아한다', questionType: 'personality', hollandCode: 'I' },
    { questionText: '논리적이고 체계적으로 사고하는 것을 즐긴다', questionType: 'personality', hollandCode: 'I' },
    { questionText: '복잡한 문제를 분석하는 것을 좋아한다', questionType: 'personality', hollandCode: 'I' },
    { questionText: '독립적으로 일하는 것을 선호한다', questionType: 'personality', hollandCode: 'I' },
    { questionText: '과학이나 연구 활동에 관심이 많다', questionType: 'personality', hollandCode: 'I' },

    // I (탐구형) - 능력 질문
    { questionText: '수학이나 과학 문제를 잘 푼다', questionType: 'ability', hollandCode: 'I' },
    { questionText: '분석적 사고 능력이 뛰어나다', questionType: 'ability', hollandCode: 'I' },
    { questionText: '연구하고 조사하는 능력이 있다', questionType: 'ability', hollandCode: 'I' },
    { questionText: '논리적으로 추론하는 능력이 뛰어나다', questionType: 'ability', hollandCode: 'I' },
    { questionText: '복잡한 정보를 이해하고 정리할 수 있다', questionType: 'ability', hollandCode: 'I' },

    // A (예술형) - 성격 질문
    { questionText: '창의적인 활동을 즐긴다', questionType: 'personality', hollandCode: 'A' },
    { questionText: '예술적 감각이 뛰어나다고 생각한다', questionType: 'personality', hollandCode: 'A' },
    { questionText: '자유로운 분위기에서 일하는 것을 좋아한다', questionType: 'personality', hollandCode: 'A' },
    { questionText: '상상력이 풍부하다', questionType: 'personality', hollandCode: 'A' },
    { questionText: '감정 표현을 중요하게 생각한다', questionType: 'personality', hollandCode: 'A' },

    // A (예술형) - 능력 질문
    { questionText: '그림이나 디자인을 잘한다', questionType: 'ability', hollandCode: 'A' },
    { questionText: '창작 활동 능력이 뛰어나다', questionType: 'ability', hollandCode: 'A' },
    { questionText: '예술적 표현 능력이 있다', questionType: 'ability', hollandCode: 'A' },
    { questionText: '미적 감각이 뛰어나다', questionType: 'ability', hollandCode: 'A' },
    { questionText: '독창적인 아이디어를 잘 낸다', questionType: 'ability', hollandCode: 'A' },

    // S (사회형) - 성격 질문
    { questionText: '다른 사람들과 함께 일하는 것을 좋아한다', questionType: 'personality', hollandCode: 'S' },
    { questionText: '다른 사람을 도와주는 것을 즐긴다', questionType: 'personality', hollandCode: 'S' },
    { questionText: '사람들과 소통하는 것을 좋아한다', questionType: 'personality', hollandCode: 'S' },
    { questionText: '봉사활동에 관심이 많다', questionType: 'personality', hollandCode: 'S' },
    { questionText: '협력적인 분위기를 만드는 것을 좋아한다', questionType: 'personality', hollandCode: 'S' },

    // S (사회형) - 능력 질문
    { questionText: '의사소통 능력이 뛰어나다', questionType: 'ability', hollandCode: 'S' },
    { questionText: '다른 사람의 마음을 잘 이해한다', questionType: 'ability', hollandCode: 'S' },
    { questionText: '갈등을 중재하고 해결하는 능력이 있다', questionType: 'ability', hollandCode: 'S' },
    { questionText: '팀워크를 이끌어내는 능력이 있다', questionType: 'ability', hollandCode: 'S' },
    { questionText: '사람들을 가르치는 능력이 있다', questionType: 'ability', hollandCode: 'S' },

    // E (진취형) - 성격 질문
    { questionText: '리더 역할을 맡는 것을 좋아한다', questionType: 'personality', hollandCode: 'E' },
    { questionText: '경쟁적인 상황을 즐긴다', questionType: 'personality', hollandCode: 'E' },
    { questionText: '목표 달성을 위해 적극적으로 노력한다', questionType: 'personality', hollandCode: 'E' },
    { questionText: '새로운 도전을 즐긴다', questionType: 'personality', hollandCode: 'E' },
    { questionText: '성과를 내는 것에 큰 만족감을 느낀다', questionType: 'personality', hollandCode: 'E' },

    // E (진취형) - 능력 질문
    { questionText: '리더십 능력이 뛰어나다', questionType: 'ability', hollandCode: 'E' },
    { questionText: '설득력이 있다', questionType: 'ability', hollandCode: 'E' },
    { questionText: '조직을 관리하는 능력이 있다', questionType: 'ability', hollandCode: 'E' },
    { questionText: '사업적 감각이 있다', questionType: 'ability', hollandCode: 'E' },
    { questionText: '협상 능력이 뛰어나다', questionType: 'ability', hollandCode: 'E' },

    // C (관습형) - 성격 질문
    { questionText: '체계적이고 조직적인 일을 좋아한다', questionType: 'personality', hollandCode: 'C' },
    { questionText: '정확하고 세밀한 작업을 선호한다', questionType: 'personality', hollandCode: 'C' },
    { questionText: '규칙과 절차를 따르는 것을 좋아한다', questionType: 'personality', hollandCode: 'C' },
    { questionText: '안정적이고 예측 가능한 환경을 선호한다', questionType: 'personality', hollandCode: 'C' },
    { questionText: '책임감이 강하다', questionType: 'personality', hollandCode: 'C' },

    // C (관습형) - 능력 질문
    { questionText: '사무 업무를 잘 처리한다', questionType: 'ability', hollandCode: 'C' },
    { questionText: '정확하고 꼼꼼하게 일을 처리한다', questionType: 'ability', hollandCode: 'C' },
    { questionText: '자료를 체계적으로 정리하는 능력이 있다', questionType: 'ability', hollandCode: 'C' },
    { questionText: '계산이나 수치 처리를 잘한다', questionType: 'ability', hollandCode: 'C' },
    { questionText: '컴퓨터나 사무기기를 잘 다룬다', questionType: 'ability', hollandCode: 'C' },
  ];

  await prisma.careerPersonalityQuestion.createMany({
    data: sampleQuestions.map(q => ({
      questionText: q.questionText,
      questionType: q.questionType as 'personality' | 'ability',
      hollandCode: q.hollandCode as 'R' | 'I' | 'A' | 'S' | 'E' | 'C',
      correctScore: 1,
      incorrectScore: 0,
      isActive: true,
    })),
  });
}