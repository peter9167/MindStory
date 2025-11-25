import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

interface UserInfo {
  school: string | null;
  grade: string | null;
}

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
 * 유저 정보 가져오기
 */
async function getUserInfo(request: NextRequest): Promise<UserInfo | null> {
  try {
    const authHeader = request.headers.get('authorization');
    let token = extractTokenFromHeader(authHeader);

    if (!token) {
      token = request.cookies.get('access_token')?.value || null;
    }

    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload || payload.type !== 'access') return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { school: true, grade: true }
    });

    return user;
  } catch {
    return null;
  }
}

/**
 * AI 문제 생성 API - Gemini 2.5 Flash 통합
 */
export async function POST(request: NextRequest) {
  let body: QuizGenerateRequest;

  try {
    // 유저 정보 가져오기 (인증 실패해도 문제 생성은 진행)
    const userInfo = await getUserInfo(request);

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

    // Gemini API로 문제 생성 (유저 정보 포함)
    const result = await generateQuizWithGemini(body, userInfo);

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
async function generateQuizWithGemini(request: QuizGenerateRequest, userInfo: UserInfo | null) {
  const prompt = createQuizPrompt(request, userInfo);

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
 * 학습내용이 구체적인지 판단 (중단원 > 소단원 형식 등)
 */
function isDetailedLearningContent(learningContent: string | undefined): boolean {
  if (!learningContent) return false;

  // 구체적인 학습내용 패턴: ">" 포함, 장/절/단원 번호, 또는 긴 설명
  const detailedPatterns = [
    />/,                          // "중단원 > 소단원" 형식
    /\d+\.\s*\S+/,               // "1. 함수의 정의" 형식
    /[IVX]+\.\s*\S+/,            // "II. 함수" 형식
    /단원|장|절|챕터|chapter/i,   // 단원, 장, 절 언급
    /.{30,}/                      // 30자 이상의 상세 설명
  ];

  return detailedPatterns.some(pattern => pattern.test(learningContent));
}

/**
 * 퀴즈 생성 프롬프트 작성
 */
function createQuizPrompt(request: QuizGenerateRequest, userInfo: UserInfo | null): string {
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

  const hasDetailedLearningContent = isDetailedLearningContent(request.learningContent);
  const hasSSSOrCoreTalk = !!(request.selfStudyStory || request.coreTalk);

  // 유저 정보 문자열 생성
  const userInfoText = userInfo?.grade
    ? `- **학습자 수준**: ${userInfo.school || ''} ${userInfo.grade}`.trim()
    : '';

  // 문제 출제 전략 결정
  let questionStrategy = '';

  if (hasDetailedLearningContent) {
    // Case 1: 학습내용이 구체적 (중단원 > 소단원 형식)
    questionStrategy = `
**📚 문제 출제 전략: 학습내용 중심**

학습내용에 구체적인 교과서 범위가 명시되어 있습니다.

**우선순위 1 (70-80%): 학습내용(교과서 범위)에서 출제**
- "${request.learningContent}"에 명시된 범위에서 전형적인 문제를 출제하세요
- ${request.textbook || '해당 교재'}의 해당 단원에서 나올 법한 문제를 만드세요

**우선순위 2 (20-30%): SSS/핵심talk 참고**
${hasSSSOrCoreTalk
  ? `- SSS와 핵심talk는 학생이 이미 공부한 내용입니다
- 이것을 그대로 문제로 내지 말고, 비슷한 유형/난이도의 새로운 문제를 출제하세요`
  : '- SSS/핵심talk가 없으므로 학습내용 범위에서만 출제하세요'}`;
  } else if (hasSSSOrCoreTalk) {
    // Case 2: 학습내용은 단순하지만 SSS/핵심talk가 있음
    questionStrategy = `
**📚 문제 출제 전략: SSS/핵심talk 중심**

학습내용이 단순하거나 키워드만 있습니다. SSS와 핵심talk를 적극 활용하세요.

**핵심 원칙:**
- SSS(학생이 공부한 내용)와 핵심talk(예상 문제)에서 **학생이 실제로 공부한 개념**을 파악하세요
- 그 개념들을 바탕으로 **새로운 문제**를 출제하세요
- 학습내용 "${request.learningContent || request.subject}"은 큰 주제로만 참고하세요

**⚠️ 주의:**
- SSS/핵심talk 내용을 그대로 문제로 만들지 마세요
- 학생이 공부한 개념의 **다른 예시**나 **응용 문제**를 출제하세요

예시:
- SSS: "이차함수 y=ax²+bx+c의 그래프 평행이동을 공부함"
→ ✅ 좋은 문제: 다른 이차함수로 평행이동 문제 출제
→ ❌ 나쁜 문제: "y=ax²+bx+c의 평행이동이란?" (이미 공부한 내용 그대로)`;
  } else {
    // Case 3: 학습내용도 단순하고 SSS/핵심talk도 없음
    questionStrategy = `
**📚 문제 출제 전략: 교재 기반 추론**

학습내용이 단순하고 SSS/핵심talk도 없습니다. 교재 정보를 최대한 활용하세요.

**핵심 원칙:**
- "${request.subject}" 과목의 "${request.textbook || '교과서'}" (${request.publisher || '출판사 미지정'})에서
- "${request.learningContent || request.subject}" 주제에 해당하는 핵심 개념을 찾아 출제하세요
${userInfo?.grade ? `- 학습자가 ${userInfo.grade}이므로 해당 학년 수준에 맞는 문제를 출제하세요` : ''}

**문제 유형:**
- 해당 과목/교재의 기본 개념 확인 문제
- 핵심 용어와 정의 문제
- 간단한 적용/응용 문제`;
  }

  return `
당신은 한국 중·고등학교 학습 평가 전문가입니다. 학습자가 입력한 정보를 바탕으로 ${questionTypeText} ${request.questionCount}개를 생성해주세요.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 학습자 정보
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- **과목**: ${request.subject}
${request.textbook ? `- **교재명**: ${request.textbook}` : ''}
${request.publisher ? `- **출판사**: ${request.publisher}` : ''}
${userInfoText}
${request.learningContent ? `- **학습내용**: ${request.learningContent}` : ''}
${request.selfStudyStory ? `- **SSS (학생이 공부한 내용)**: ${request.selfStudyStory}` : ''}
${request.coreTalk ? `- **핵심talk (학생이 예상한 문제)**: ${request.coreTalk}` : ''}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${questionStrategy}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️ **절대 규칙**:
1. 반드시 "${request.subject}" 과목의 내용만 출제
2. ${userInfo?.grade ? `${userInfo.grade} 수준에 맞는 난이도로 출제` : '중·고등학교 수준에 맞게 출제'}
3. 어떤 상황에서든 **의미있는 문제**를 출제해야 함

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📝 제목 생성 규칙
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. 먼저 ${request.questionCount}개 문제를 생성
2. 생성한 문제들의 핵심 주제를 파악
3. 간결하고 의미있는 제목 작성

✅ 좋은 제목: "이차함수의 그래프 평행이동", "세포 분열과 DNA 복제"
❌ 나쁜 제목: "II. 함수 > 1. 이차함수" (목차 형식 금지)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚙️ 문제 형식
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- **문제 유형**: ${questionTypeText}
- **문제 개수**: ${request.questionCount}개
- **난이도**: ${request.difficulty === 'easy' ? '쉬움' : request.difficulty === 'medium' ? '보통' : '어려움'}

${request.questionType === 'multiple-choice' ? `**객관식 필수 사항:**
- 모든 문제에 "options" 배열 (4개 보기) 필수
- correctAnswer는 options 중 하나와 정확히 일치` : `**OX 문제 필수 사항:**
- 명확하게 O/X로 답할 수 있는 진술
- 애매하지 않은 명확한 문장`}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📤 출력 형식 (JSON만 출력)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
{
  "title": "핵심 주제 제목",
  "questions": [${questionTypeExamples}
    ... (총 ${request.questionCount}개)
  ]
}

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
