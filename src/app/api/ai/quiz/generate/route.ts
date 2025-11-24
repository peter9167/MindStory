import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

const QuizGenerateRequestSchema = z.object({
  subject: z.string().min(1, '과목이 필요합니다').max(100),
  textbook: z.string().max(200).optional(),
  publisher: z.string().max(100).optional(),
  learningContent: z.string().max(5000).optional(),
  selfStudyStory: z.string().max(5000).optional(),
  coreTalk: z.string().max(5000).optional(),
  questionType: z.enum(['multiple-choice', 'ox']),
  questionCount: z.number().int().min(1).max(20),
  difficulty: z.enum(['easy', 'medium', 'hard'])
});

type QuizGenerateRequest = z.infer<typeof QuizGenerateRequestSchema>;

interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'ox';
  title?: string;
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
}

/**
 * AI 문제 생성 API - Gemini 2.5 Flash 통합
 */
export async function POST(request: NextRequest) {
  let body: QuizGenerateRequest;

  try {
    const rawBody = await request.json();

    // Zod 검증
    const validated = QuizGenerateRequestSchema.safeParse(rawBody);
    if (!validated.success) {
      return NextResponse.json(
        { error: '입력 데이터가 올바르지 않습니다.', details: validated.error.errors },
        { status: 400 }
      );
    }

    body = validated.data;

    // Gemini API로 문제 생성
    const result = await generateQuizWithGemini(body);

    // 성공 시 응답
    return NextResponse.json(result);
  } catch (error) {
    console.error('Quiz generation error:', error);

    // 에러 발생 시 Fallback Mock 데이터 사용
    if (!body!) {
      return NextResponse.json(
        { error: '요청 데이터를 읽을 수 없습니다.' },
        { status: 400 }
      );
    }

    const fallbackQuiz = generateFallbackQuiz(body!);
    return NextResponse.json(fallbackQuiz);
  }
}

/**
 * Gemini API를 사용하여 문제 생성
 */
async function generateQuizWithGemini(request: QuizGenerateRequest) {
  const prompt = createQuizPrompt(request);

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY!,
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 16384,
          },
          tools: [],
          toolConfig: {
            functionCallingConfig: {
              mode: 'NONE',
            },
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API 오류: ${response.status}`);
    }

    const data = await response.json();

    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error('Gemini API 응답 형식이 올바르지 않습니다.');
    }

    // Gemini 응답에서 텍스트 추출
    const content = data.candidates[0].content;
    let generatedText = '';

    if (content.parts && content.parts[0] && content.parts[0].text) {
      generatedText = content.parts[0].text;
    } else if (data.candidates[0].text) {
      generatedText = data.candidates[0].text;
    } else {
      console.error('Unexpected response structure:', JSON.stringify(data, null, 2));
      throw new Error('Gemini API 응답에서 텍스트를 찾을 수 없습니다.');
    }

    if (!generatedText || generatedText.trim().length === 0) {
      throw new Error('AI가 빈 응답을 반환했습니다.');
    }

    // JSON 파싱
    const quizData = parseQuizResponse(generatedText);

    // ID 생성 (클라이언트 UUID 패턴)
    quizData.questions = quizData.questions.map(q => ({
      ...q,
      id: uuidv4(),
    }));

    return {
      title: quizData.title,
      questions: quizData.questions,
      metadata: {
        subject: request.subject,
        textbook: request.textbook,
        difficulty: request.difficulty,
        questionCount: quizData.questions.length,
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error('Gemini API 호출 실패:', error);
    throw error;
  }
}

/**
 * 퀴즈 생성 프롬프트 작성
 */
function createQuizPrompt(request: QuizGenerateRequest): string {
  const questionTypeText = request.questionType === 'ox' ? 'OX 문제' : '객관식 4지선다 문제';
  const questionTypeExamples = request.questionType === 'ox'
    ? `
    {
      "type": "ox",
      "question": "문제 내용 (O/X로 답할 수 있는 진술)",
      "correctAnswer": "O 또는 X",
      "explanation": "해설"
    }`
    : `
    {
      "type": "multiple-choice",
      "question": "다음 중 가장 적절한 것은?",
      "options": [
        "첫 번째 보기 내용",
        "두 번째 보기 내용",
        "세 번째 보기 내용",
        "네 번째 보기 내용"
      ],
      "correctAnswer": "첫 번째 보기 내용",
      "explanation": "정답이 첫 번째 보기인 이유를 설명합니다."
    }`;

  return `
당신은 학습 평가 전문가입니다. 학습자가 입력한 정보를 바탕으로 ${questionTypeText} ${request.questionCount}개를 생성해주세요.

⚠️⚠️⚠️ 절대 규칙 ⚠️⚠️⚠️
1. 반드시 "${request.subject}" 과목에 관련된 문제만 출제하세요
2. 다른 과목의 내용은 절대 포함하지 마세요
3. 아래 학습 정보를 올바르게 활용해서 문제를 만드세요

학습자 정보:
- **과목**: ${request.subject}
${request.textbook ? `- **교재명**: ${request.textbook}` : ''}
${request.publisher ? `- **출판사**: ${request.publisher}` : ''}
${request.learningContent ? `- **학습내용 (교과서 범위)**: ${request.learningContent}` : ''}
${request.selfStudyStory ? `- **SSS (학생이 공부한 내용 요약)**: ${request.selfStudyStory}` : ''}
${request.coreTalk ? `- **핵심 talk (학생이 예상한 문제)**: ${request.coreTalk}` : ''}

⚠️⚠️⚠️ 매우 중요한 문제 출제 원칙 ⚠️⚠️⚠️

**우선순위 1: 학습내용(교과서 범위)에서 문제 출제 (70-80%)**
- 위의 "학습내용"에 명시된 교과서 범위와 단원에서 출제되는 전형적인 문제를 만드세요
- 교과서와 ${request.textbook ? request.textbook : '교재'}에 나올 법한 문제를 출제하세요

**우선순위 2: SSS와 핵심 talk는 참고만 (20-30%)**
- SSS와 핵심 talk는 학생이 이미 공부한 내용입니다
- 이것을 그대로 문제로 내지 마세요!
- 대신, 이것과 비슷한 난이도/유형의 문제를 학습내용 범위 내에서 출제하세요
- SSS와 핵심 talk를 보고 어떤 유형의 문제를 내면 좋을지 참고만 하세요

예시:
- SSS: "과거완료 시제의 용법을 공부했다"
- 핵심 talk: "과거완료와 과거시제의 차이"
→ ❌ 나쁜 문제: "과거완료와 과거시제의 차이는?" (학생이 이미 공부한 내용)
→ ✅ 좋은 문제: 학습내용 범위 내의 다른 과거완료 예문으로 새로운 문제 출제

❌ 절대 금지:
- SSS나 핵심 talk에 적힌 내용을 그대로 문제로 만들지 마세요
- 학생이 이미 정리한 내용을 다시 물어보지 마세요

문제 생성 순서:
1. 먼저 ${questionTypeText} ${request.questionCount}개를 생성하세요
2. 생성한 ${request.questionCount}개 문제를 모두 읽고 분석하세요
3. 문제들의 공통 주제와 핵심 개념을 파악하여 제목을 만드세요

제목 생성 규칙 (매우 중요):
❌ **절대 금지 사항**:
   - 학습내용 필드를 그대로 복사하지 마세요
   - "5. 아메리카 > 2. 민족과 문화" 같은 목차 형식 금지
   - 중단원, 대단원, 장 번호 등을 제목에 포함하지 마세요
   - 과목명, 교재명, 출판사명을 제목에 넣지 마세요

✅ **반드시 지켜야 할 사항**:
   - ${request.questionCount}개 문제를 직접 분석해서 핵심 주제를 도출하세요
   - 간결하고 의미있는 설명형 제목을 만드세요
   - 학생이 "아, 이게 무슨 내용이었지" 바로 알 수 있게 작성

제목 예시:
✅ 좋은 제목: "콜럼버스의 아메리카 발견과 원주민 영향"
✅ 좋은 제목: "유럽 열강의 신대륙 진출 배경과 결과"
✅ 좋은 제목: "2차 함수의 그래프와 최댓값 구하기"
❌ 나쁜 제목: "5. 아메리카 > 2. 아메리카의 다양한 민족과 문화"
❌ 나쁜 제목: "II. 함수 > 1. 함수의 뜻과 그래프"

문제 생성 요구사항:
- **과목 엄수**: 반드시 "${request.subject}" 과목의 내용만 출제
- **학습내용 우선**: 70-80%는 학습내용(교과서 범위)에서 직접 출제
- **SSS/핵심톡 활용**: 20-30%는 SSS/핵심톡과 비슷한 유형으로 학습내용에서 출제
- **${questionTypeText} ${request.questionCount}개**: 모든 문제는 ${questionTypeText}로 작성
${request.questionType === 'multiple-choice' ? '- ⚠️ **매우 중요**: 각 문제는 반드시 "options" 배열에 4개의 보기를 포함해야 합니다\n- options 배열이 없거나 비어있으면 문제가 표시되지 않습니다\n- 보기는 학습내용(교과서 범위)에서 나올 수 있는 내용으로 작성하세요\n- 정답(correctAnswer)은 반드시 options 배열의 값 중 하나와 정확히 일치해야 합니다\n- 예시: "options": ["보기1", "보기2", "보기3", "보기4"], "correctAnswer": "보기1"' : '- 각 문제는 O(맞다) 또는 X(틀리다)로 답할 수 있는 명확한 진술이어야 합니다\n- 진술은 학습내용(교과서 범위)에서 나올 수 있는 내용이어야 합니다\n- 진술은 명확하고 애매하지 않게 작성하세요'}
- 교과서에 나올 법한 전형적인 문제 유형으로 출제
- 암기형 문제와 이해/응용형 문제를 적절히 섞어서 출제
- 각 문제는 간결하고 명확하게 작성
- 해설은 왜 그것이 정답인지 "${request.subject}" 과목의 개념으로 설명

❌ 절대 금지 사항:
- "${request.subject}"이 아닌 다른 과목의 문제 출제 금지
- SSS나 핵심 talk에 적힌 내용을 그대로 문제로 만들기 금지
- 학습내용 범위를 벗어난 문제 출제 금지
- 일반 상식이나 학습 정보와 무관한 문제 출제 금지

난이도: ${request.difficulty === 'easy' ? '쉬움' : request.difficulty === 'medium' ? '보통' : '어려움'}

⚠️ **매우 중요 - 반드시 지켜야 할 JSON 형식**:

{
  "title": "문제를 종합적으로 분석한 핵심 주제 제목",
  "questions": [${questionTypeExamples}${request.questionType === 'multiple-choice' ? ',\n    {\n      "type": "multiple-choice",\n      "question": "두 번째 문제 내용",\n      "options": [\n        "보기 1",\n        "보기 2",\n        "보기 3",\n        "보기 4"\n      ],\n      "correctAnswer": "보기 1",\n      "explanation": "해설"\n    }' : ''}
    ... (총 ${request.questionCount}개)
  ]
}

${request.questionType === 'multiple-choice' ? '⚠️⚠️⚠️ 객관식 문제 필수 사항 ⚠️⚠️⚠️\n- 모든 문제에 "options" 배열이 반드시 있어야 합니다!\n- options가 없으면 문제가 표시되지 않습니다!\n- options는 반드시 4개의 문자열 배열입니다!\n- correctAnswer는 반드시 options 중 하나와 정확히 일치해야 합니다!' : ''}

중요: 반드시 유효한 JSON 형식만 출력하세요. 마크다운 코드 블록이나 다른 텍스트는 포함하지 마세요.
`;
}

/**
 * AI 응답에서 JSON 파싱
 */
function parseQuizResponse(response: string): {
  title: string;
  questions: Omit<QuizQuestion, 'id'>[];
} {
  // JSON 블록 추출 시도
  let jsonText = response.trim();

  // 마크다운 코드 블록 제거
  const jsonMatch =
    response.match(/```json\n([\s\S]*?)\n```/) ||
    response.match(/```\n([\s\S]*?)\n```/) ||
    response.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    jsonText = jsonMatch[1] || jsonMatch[0];
  }

  // JSON 복구 시도 (불완전한 JSON 처리)
  if (!jsonText.trim().endsWith('}')) {
    const openBraces = (jsonText.match(/\{/g) || []).length;
    const closeBraces = (jsonText.match(/\}/g) || []).length;
    const missingBraces = openBraces - closeBraces;

    if (missingBraces > 0) {
      jsonText = jsonText + '}'.repeat(missingBraces);
    }
  }

  // 마지막 쉼표 제거
  jsonText = jsonText.replace(/,(\s*[}\]])/g, '$1');

  try {
    const parsed = JSON.parse(jsonText);

    if (!parsed.title || !parsed.questions || !Array.isArray(parsed.questions)) {
      throw new Error('JSON 구조가 올바르지 않습니다.');
    }

    // 각 문제 유효성 검사
    for (let i = 0; i < parsed.questions.length; i++) {
      const question = parsed.questions[i];

      // 객관식 문제는 반드시 options가 있어야 함
      if (question.type === 'multiple-choice') {
        if (!question.options || !Array.isArray(question.options) || question.options.length === 0) {
          console.error(`문제 ${i + 1}번에 options가 없습니다:`, question);
          throw new Error(`문제 ${i + 1}번에 보기가 생성되지 않았습니다.`);
        }

        // 정답이 options에 포함되어 있는지 확인
        if (!question.options.includes(question.correctAnswer)) {
          console.error(`문제 ${i + 1}번의 정답이 보기에 없습니다:`, question);
          throw new Error(`문제 ${i + 1}번의 정답이 보기에 포함되어 있지 않습니다.`);
        }
      }

      // 필수 필드 확인
      if (!question.question || !question.correctAnswer) {
        console.error(`문제 ${i + 1}번의 필수 필드가 누락되었습니다:`, question);
        throw new Error(`문제 ${i + 1}번의 필수 필드가 누락되었습니다.`);
      }
    }

    return parsed;
  } catch (error) {
    console.error('JSON 파싱 실패:', error);
    console.log('원본 응답 (처음 500자):', response.substring(0, 500));
    throw new Error('AI 응답을 파싱할 수 없습니다.');
  }
}

/**
 * AI 생성 실패 시 Fallback 문제 세트 생성
 */
function generateFallbackQuiz(request: QuizGenerateRequest) {
  // 간결한 제목 생성: 학습 내용만
  const title = `${request.learningContent || request.textbook || request.subject} 학습 평가`;

  const questions: QuizQuestion[] = Array.from({ length: 10 }, (_, i) => {
    const baseQuestion = {
      id: uuidv4(),
      type: request.questionType,
      question: `${request.subject} 관련 문제 ${i + 1}: ${
        request.learningContent
          ? request.learningContent.substring(0, 30) + '...'
          : '학습 내용'
      }에 대한 핵심 개념은 무엇입니까?`,
      explanation: `${request.subject} 학습 내용을 바탕으로 한 핵심 개념입니다.`,
    };

    if (request.questionType === 'multiple-choice') {
      return {
        ...baseQuestion,
        options: [
          `${request.subject}의 핵심 개념 ${i + 1}-1`,
          `${request.subject}의 핵심 개념 ${i + 1}-2`,
          `${request.subject}의 핵심 개념 ${i + 1}-3`,
          `${request.subject}의 핵심 개념 ${i + 1}-4`,
        ],
        correctAnswer: `${request.subject}의 핵심 개념 ${i + 1}-1`,
      };
    } else {
      // OX 문제
      return {
        ...baseQuestion,
        correctAnswer: 'O',
      };
    }
  });

  return {
    title,
    questions,
    metadata: {
      subject: request.subject,
      textbook: request.textbook,
      difficulty: request.difficulty,
      questionCount: questions.length,
      generatedAt: new Date().toISOString(),
      isFallback: true,
    },
  };
}
