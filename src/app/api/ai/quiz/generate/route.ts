import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';

interface QuizGenerateRequest {
  subject: string;
  textbook?: string;
  publisher?: string;
  learningContent?: string;
  selfStudyStory?: string;
  coreTalk?: string;
  questionType: 'multiple-choice' | 'ox';
  questionCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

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
    body = await request.json();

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
      "question": "문제 내용",
      "options": ["보기1", "보기2", "보기3", "보기4"],
      "correctAnswer": "정답 보기 (options 중 하나와 정확히 일치)",
      "explanation": "해설"
    }`;

  return `
당신은 학습 평가 전문가입니다. 학습자가 입력한 정보를 바탕으로 ${questionTypeText} ${request.questionCount}개를 생성해주세요.

학습자 정보:
- 과목: ${request.subject}
${request.textbook ? `- 교재명: ${request.textbook}` : ''}
${request.publisher ? `- 출판사: ${request.publisher}` : ''}
${request.learningContent ? `- 학습내용: ${request.learningContent}` : ''}
${request.selfStudyStory ? `- SSS (공부 내용 요약): ${request.selfStudyStory}` : ''}
${request.coreTalk ? `- 핵심 talk (예상 문제): ${request.coreTalk}` : ''}

위 정보를 모두 균등하게 반영하여 ${questionTypeText} ${request.questionCount}개를 생성해주세요.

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
- **${questionTypeText} ${request.questionCount}개**: 모든 문제는 ${questionTypeText}로 작성
${request.questionType === 'multiple-choice' ? '- 각 문제는 4개의 보기를 제공하고, 그 중 1개만 정답입니다\n- 보기는 명확하고 혼동되지 않게 작성하세요\n- 정답은 options 배열의 값과 정확히 일치해야 합니다' : '- 각 문제는 O(맞다) 또는 X(틀리다)로 답할 수 있는 명확한 진술이어야 합니다\n- 진술은 명확하고 애매하지 않게 작성하세요'}
- 학습내용, SSS, 핵심 talk의 정보를 균등하게 반영
- 암기형 문제와 이해/응용형 문제를 적절히 섞어서 출제
- 각 문제는 간결하고 명확하게 작성
- 해설은 왜 그것이 정답인지 설명

난이도: ${request.difficulty === 'easy' ? '쉬움' : request.difficulty === 'medium' ? '보통' : '어려움'}

다음 JSON 형식으로만 응답해주세요. 다른 설명은 포함하지 마세요:

{
  "title": "문제를 종합적으로 분석한 핵심 주제 제목",
  "questions": [${questionTypeExamples}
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

  const questions: QuizQuestion[] = Array.from({ length: 10 }, (_, i) => ({
    id: uuidv4(),
    type: 'short-answer' as const,
    question: `${request.subject} 관련 문제 ${i + 1}: ${
      request.learningContent
        ? request.learningContent.substring(0, 30) + '...'
        : '학습 내용'
    }에 대한 핵심 개념은 무엇입니까?`,
    correctAnswer: `${request.subject}의 핵심 개념 ${i + 1}`,
    explanation: `${request.subject} 학습 내용을 바탕으로 한 핵심 개념입니다.`,
  }));

  return {
    title,
    questions,
    metadata: {
      subject: request.subject,
      textbook: request.textbook,
      difficulty: request.difficulty,
      questionCount: questions.length,
      generatedAt: new Date().toISOString(),
    },
  };
}
