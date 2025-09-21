import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    console.log('Gemini API 키 확인:', process.env.GEMINI_API_KEY ? '설정됨' : '설정되지 않음');
    
    // 간단한 테스트 프롬프트
    const testPrompt = '안녕하세요. 간단하게 "테스트 성공"이라고 답변해주세요.';
    
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY!
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: testPrompt
          }]
        }],
        generationConfig: {
          temperature: 0.1,
          topK: 1,
          topP: 0.1,
          maxOutputTokens: 100,
        }
      })
    });

    console.log('Gemini API 응답 상태:', response.status);
    console.log('Gemini API 응답 헤더:', Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API 에러 응답:', errorText);
      
      return NextResponse.json({
        success: false,
        status: response.status,
        statusText: response.statusText,
        error: errorText,
        apiKeyExists: !!process.env.GEMINI_API_KEY,
        apiKeyPrefix: process.env.GEMINI_API_KEY ? `${process.env.GEMINI_API_KEY.substring(0, 10)  }...` : 'N/A'
      });
    }

    const data = await response.json();
    console.log('=== Gemini 2.5 전체 응답 구조 ===');
    console.log(JSON.stringify(data, null, 2));
    
    // 응답 구조 상세 분석
    if (data.candidates && data.candidates[0]) {
      console.log('=== candidates[0] 구조 ===');
      console.log('content:', data.candidates[0].content);
      if (data.candidates[0].content && data.candidates[0].content.parts) {
        console.log('parts length:', data.candidates[0].content.parts.length);
        console.log('parts[0]:', data.candidates[0].content.parts[0]);
      }
    }

    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text || '응답 없음';

    return NextResponse.json({
      success: true,
      status: response.status,
      response: generatedText,
      apiKeyExists: !!process.env.GEMINI_API_KEY,
      apiKeyPrefix: process.env.GEMINI_API_KEY ? `${process.env.GEMINI_API_KEY.substring(0, 10)  }...` : 'N/A'
    });

  } catch (error) {
    console.error('Gemini API 테스트 중 오류:', error);
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      apiKeyExists: !!process.env.GEMINI_API_KEY,
      apiKeyPrefix: process.env.GEMINI_API_KEY ? `${process.env.GEMINI_API_KEY.substring(0, 10)  }...` : 'N/A'
    });
  }
}