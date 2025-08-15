// AI 종합 프로파일 생성기 - Gemini API 활용

export interface AIProfileInput {
  careerCode: string;
  analysisData: {
    majorField: string;
    majorDepartment: string;
    suitableJob: string;
    personalityTraits: string;
    workTraits: string;
    learningPreference: string;
  };
}

/**
 * Gemini API를 사용하여 AI 종합 프로파일 생성
 * @param input 사용자 입력 데이터
 * @returns 생성된 종합 프로파일
 */
export async function generateAIComprehensiveProfile(
  input: AIProfileInput
): Promise<string> {
  const { careerCode, analysisData } = input;

  // RIASEC 진로코드 설명 매핑
  const riasecDescriptions = {
    R: '현실형(Realistic) - 손으로 만지고 조작할 수 있는 구체적이고 실제적인 활동을 선호',
    I: '탐구형(Investigative) - 관찰하고 분석하며 문제를 해결하는 활동을 선호',
    A: '예술형(Artistic) - 자유롭고 창의적이며 예술적인 활동을 선호',
    S: '사회형(Social) - 다른 사람을 도와주고 가르치며 협력하는 활동을 선호',
    E: '진취형(Enterprising) - 설득하고 관리하며 리더십을 발휘하는 활동을 선호',
    C: '관습형(Conventional) - 체계적이고 질서정연한 활동을 선호'
  };

  // 진로코드의 주요 유형과 부유형 설명
  const primaryType = careerCode[0] as keyof typeof riasecDescriptions;
  const secondaryType = careerCode[1] as keyof typeof riasecDescriptions;

  const prompt = `
당신은 전문적인 진로상담사입니다. 학습자의 RIASEC 진로성격검사 결과와 자기분석 내용을 바탕으로 종합적인 프로파일을 작성해주세요.

학습자 정보:
진로코드: ${careerCode}
- 주유형: ${riasecDescriptions[primaryType]}
- 부유형: ${riasecDescriptions[secondaryType]}

학습자가 작성한 자기분석:
전공계열: ${analysisData.majorField}
전공학과: ${analysisData.majorDepartment}  
적합한 직업: ${analysisData.suitableJob}
성격특성: ${analysisData.personalityTraits}
작업특성: ${analysisData.workTraits}
선호학습: ${analysisData.learningPreference}

다음 구조로 종합 프로파일을 작성해주세요:

1. 긍정적 평가 (잘한 부분)
학습자가 입력한 각 분석 항목(전공계열, 전공학과, 적합한 직업, 성격특성, 작업특성, 선호학습)에 대해 진로코드와 얼마나 잘 맞는지 구체적으로 평가하고 칭찬해주세요. "당신의 유형에 맞다"가 아니라 "입력하신 전공계열이 진로코드에 매우 적합합니다", "작성하신 성격특성이 잘 분석되었습니다" 같은 식으로 입력한 내용 자체를 평가해주세요.

2. 개선 및 보완 제안  
학습자가 입력한 각 분석 항목에 대해 부족한 점이나 더 깊이 고려해볼 부분들을 제시해주세요. 단순히 "더 탐색해보세요"가 아니라 구체적으로 어떤 부분을 어떻게 보완하면 좋을지 제안해주세요.

3. 종합 프로파일
학습자의 전체적인 진로 특성과 잠재력을 상세하게 기술하고, 앞으로의 발전 방향과 성장 가능성을 구체적으로 제시해주세요. 이 부분은 충분히 길고 상세하게 작성해주세요.

작성 지침:
- 마크다운이나 HTML, 별표(**) 같은 모든 마크업 언어와 기호를 사용하지 마세요
- 친근하고 격려적인 톤으로 작성해주세요
- 구체적이고 실용적인 조언을 포함해주세요
- 진로코드 특성을 반영한 개인화된 내용으로 작성해주세요
- 전체 분량: 1000-1500자 정도로 충분히 상세하게 작성해주세요
- 각 섹션을 명확히 구분해서 작성해주세요

종합 프로파일을 작성해주세요.
`;

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY!
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 16384, // 프로필은 중간 크기로 설정
        },
        // Thinking 기능 비활성화
        tools: [],
        toolConfig: {
          functionCallingConfig: {
            mode: "NONE"
          }
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API 오류: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
      throw new Error('Gemini API 응답 형식이 올바르지 않습니다.');
    }

    // Gemini 2.5 응답 구조 안전하게 접근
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

    // 마크업 문자 제거
    const cleanedText = generatedText
      .replace(/\*\*/g, '') // ** 제거
      .replace(/\* /g, '')  // * + 공백 먼저 제거
      .replace(/\*/g, '')   // * 제거
      .replace(/#{1,6}\s/g, '') // # 헤더 제거
      .trim();

    return cleanedText;

  } catch (error) {
    console.error('AI 프로파일 생성 중 오류:', error);
    
    // 기본 템플릿 프로파일 반환
    return generateFallbackProfile(input);
  }
}

/**
 * AI 생성 실패 시 기본 템플릿 프로파일 생성
 */
function generateFallbackProfile(input: AIProfileInput): string {
  const { careerCode, analysisData } = input;
  
  // 진로코드별 특성 설명
  const riasecCharacteristics = {
    R: { name: '현실형', traits: '실용적이고 기술적인 능력', work: '구체적인 결과물을 만들어내는' },
    I: { name: '탐구형', traits: '분석적이고 논리적인 사고', work: '탐구하고 연구하는' },
    A: { name: '예술형', traits: '창의적이고 상상력이 풍부한', work: '자유롭고 창의적인' },
    S: { name: '사회형', traits: '협력적이고 봉사정신이 강한', work: '사람들과 함께하는' },
    E: { name: '진취형', traits: '리더십과 추진력이 있는', work: '목표 달성을 위해 적극적으로 도전하는' },
    C: { name: '관습형', traits: '체계적이고 정확성을 추구하는', work: '규칙과 절차를 중시하는' }
  };
  
  const primaryType = careerCode[0] as keyof typeof riasecCharacteristics;
  const secondaryType = careerCode[1] as keyof typeof riasecCharacteristics;
  
  return `
진로 종합 프로파일 (${careerCode}형)

1. 긍정적 평가 (잘한 부분)

입력하신 전공계열인 ${analysisData.majorField}는 ${primaryType}형의 특성과 잘 부합하는 선택입니다. ${riasecCharacteristics[primaryType].name} 유형의 사람들이 주로 관심을 갖는 분야로, 자신의 성향을 잘 파악하고 계신 것으로 보입니다.

선택하신 전공학과인 ${analysisData.majorDepartment}도 진로코드에 매우 적합한 선택이라고 할 수 있습니다. 이는 ${primaryType}형과 ${secondaryType}형의 특성을 모두 활용할 수 있는 전공 분야입니다.

기재하신 적합한 직업인 ${analysisData.suitableJob}는 진로코드 특성을 매우 잘 반영한 직업 선택입니다. ${riasecCharacteristics[primaryType].work} 업무 환경에서 역량을 발휘할 수 있을 것으로 예상됩니다.

작성하신 성격특성인 ${analysisData.personalityTraits}는 ${primaryType}형의 전형적인 특성을 잘 보여주고 있습니다. 자신의 성격을 객관적으로 분석하고 표현한 점이 인상적입니다.

입력하신 작업특성인 ${analysisData.workTraits}는 ${primaryType}형이 선호하는 작업 환경과 일치하며, 향후 직장 선택 시 중요한 기준이 될 것입니다.

기술하신 선호학습 방식인 ${analysisData.learningPreference}는 ${primaryType}형에게 효과적인 학습 방법으로, 자신에게 맞는 학습 스타일을 잘 파악하고 계십니다.

2. 개선 및 보완 제안

전공계열에 대한 이해를 더욱 깊이 있게 발전시키기 위해서는 해당 분야의 최신 트렌드와 기술 변화에 대해 지속적으로 관심을 갖고 학습하시기를 권합니다. 특히 ${analysisData.majorField} 분야의 미래 전망과 새로운 직업군에 대한 정보를 수집해보시면 좋겠습니다.

적합한 직업 분야를 더욱 구체화하기 위해 실제 해당 직업에 종사하는 전문가들과의 인터뷰나 현장 견학 기회를 만들어보시길 추천합니다. 이론적 이해를 넘어 실무적인 관점에서의 직업 특성을 파악할 수 있을 것입니다.

성격특성과 관련해서는 ${secondaryType}형의 특성도 함께 고려하여 더욱 균형잡힌 자기 이해를 발전시켜보시기 바랍니다. 이는 다양한 상황에서의 적응력을 높이는 데 도움이 될 것입니다.

작업특성 측면에서는 현재 선호하는 환경뿐만 아니라 도전적이고 새로운 환경에서도 성장할 수 있는 가능성을 탐색해보시기를 제안합니다.

3. 종합 프로파일

당신은 ${primaryType}형(${riasecCharacteristics[primaryType].name})을 주유형으로, ${secondaryType}형(${riasecCharacteristics[secondaryType].name})을 부유형으로 하는 진로코드 ${careerCode}형의 특성을 가지고 있습니다. 이는 ${riasecCharacteristics[primaryType].traits} 능력과 ${riasecCharacteristics[secondaryType].traits} 성향을 동시에 보유하고 있음을 의미합니다.

${analysisData.majorField} 계열의 ${analysisData.majorDepartment} 전공을 통해 전문성을 키워나가고 계시며, 이는 진로코드 특성과 매우 잘 부합하는 선택입니다. 특히 ${analysisData.suitableJob} 분야는 ${primaryType}형의 핵심 특성인 ${riasecCharacteristics[primaryType].traits} 역량을 충분히 발휘할 수 있는 영역입니다.

당신의 성격특성인 ${analysisData.personalityTraits}는 해당 분야에서 성공하는 데 필요한 핵심 자질들을 포함하고 있습니다. 또한 선호하시는 작업특성인 ${analysisData.workTraits} 환경에서 최적의 성과를 낼 수 있을 것으로 예상됩니다.

학습 측면에서 ${analysisData.learningPreference}의 방식을 선호하시는 것은 ${primaryType}형의 일반적인 학습 패턴과 일치하며, 이를 활용한 체계적인 전문성 개발이 가능할 것입니다.

향후 발전 방향으로는 현재의 전공 지식을 바탕으로 실무 경험을 쌓아나가면서, ${secondaryType}형의 특성도 함께 개발하여 더욱 다양한 역량을 갖춘 전문가로 성장할 것을 권합니다. 특히 ${riasecCharacteristics[primaryType].work} 업무와 ${riasecCharacteristics[secondaryType].work} 활동을 조화롭게 결합할 수 있는 진로 경로를 모색해보시기 바랍니다.

당신의 진로코드 ${careerCode}형은 현대 사회에서 매우 중요하고 전망이 밝은 영역들과 연결되어 있습니다. 지속적인 학습과 실무 경험을 통해 해당 분야의 전문가로서 큰 성과를 이루실 수 있을 것으로 확신합니다. 자신의 강점을 잘 알고 계시는 만큼, 이를 바탕으로 한 단계씩 목표를 달성해 나가시길 응원합니다.
`.trim();
}