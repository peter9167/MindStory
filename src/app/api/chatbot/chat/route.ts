import { NextRequest, NextResponse } from 'next/server';
import { type SectionKey, SECTION_GUIDES, getSectionTitle } from '@/lib/chatbot-sections';

interface ChatRequest {
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
  userMessage: string;
  currentSection: SectionKey | null;
}

/**
 * 챗봇 API - Gemini 2.5 Flash 사용
 */
export async function POST(request: NextRequest) {
  try {
    const body: ChatRequest = await request.json();
    const { messages, userMessage, currentSection } = body;

    // 시스템 프롬프트 생성
    const systemPrompt = createSystemPrompt(currentSection);

    // Gemini API 호출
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
              role: 'user',
              parts: [
                {
                  text: systemPrompt,
                },
              ],
            },
            ...messages.slice(-10).map((msg) => ({
              role: msg.role === 'user' ? 'user' : 'model',
              parts: [
                {
                  text: msg.content,
                },
              ],
            })),
            {
              role: 'user',
              parts: [
                {
                  text: userMessage,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 8192,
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

    // 디버깅용 응답 로깅
    console.log('Gemini API Response:', JSON.stringify(data, null, 2));

    if (!data.candidates || !data.candidates[0]) {
      console.error('No candidates in response:', data);
      throw new Error('Gemini API 응답 형식이 올바르지 않습니다.');
    }

    // Gemini 응답에서 텍스트 추출
    const candidate = data.candidates[0];
    let generatedText = '';

    // 여러 가능한 응답 형식 처리
    if (candidate.content?.parts?.[0]?.text) {
      generatedText = candidate.content.parts[0].text;
    } else if (candidate.text) {
      generatedText = candidate.text;
    } else if (candidate.output) {
      generatedText = candidate.output;
    } else {
      console.error('Cannot extract text from candidate:', candidate);
      throw new Error('Gemini API 응답에서 텍스트를 찾을 수 없습니다.');
    }

    if (!generatedText || generatedText.trim().length === 0) {
      throw new Error('AI가 빈 응답을 반환했습니다.');
    }

    return NextResponse.json({ message: generatedText.trim() });
  } catch (error) {
    console.error('Chatbot API error:', error);
    return NextResponse.json(
      {
        error: '응답을 생성할 수 없습니다.',
        message: '죄송합니다. 응답을 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
      },
      { status: 500 }
    );
  }
}

/**
 * 섹션에 맞는 시스템 프롬프트 생성
 */
function createSystemPrompt(sectionKey: SectionKey | null): string {
  const basePrompt = `당신은 학습자를 돕는 친절한 AI Teacher입니다.
학습자의 질문에 친절하고 명확하게 답변해주세요.

답변 지침:
- 친근하고 격려적인 톤으로 대화하세요
- 간결하고 이해하기 쉽게 설명하세요
- 구체적인 예시를 들어 설명하세요
- 학습자의 성장을 응원해주세요
- 한국어로 답변하세요
- 필요시 마크다운 형식(**굵게**, 1. 2. 3. 번호 목록 등)을 사용하여 가독성을 높이세요`;

  if (!sectionKey) {
    return `${basePrompt}

현재 학습자는 시간관리 페이지를 사용하고 있습니다.
시간관리, 학습 계획, 자기 관찰 등에 대한 질문에 답변해주세요.`;
  }

  const guide = SECTION_GUIDES[sectionKey];
  const sectionTitle = getSectionTitle(sectionKey);

  // 테이블 스키마 포맷팅
  const tablesInfo = guide.tables
    .map((t) => `- ${t.name}: [${t.columns.join(', ')}]${t.description ? ` - ${t.description}` : ''}`)
    .join('\n');

  return `${basePrompt}

현재 학습자는 "${sectionTitle}" 섹션을 사용하고 있습니다.

이 섹션의 정보:
- 활동 목표: ${guide.objectives.join(' ')}
- 활동 방법: ${guide.method}
- 필수 입력 항목: ${guide.requiredFields.join(', ')}

### 테이블 구조
${tablesInfo}

이 테이블들의 컬럼을 참고하여 학습자가 입력해야 할 내용에 대해 조언해주세요.`;
}
