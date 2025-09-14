// AI 학습 로드맵 생성기 - Gemini API 활용
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface LearningRoadmapInput {
  // 시간관리 데이터
  studySubjects?: Array<{
    subject: string;
    textbook: string;
    purpose: string;
    priority: string;
    weeklyHours: number;
    periodStartDate?: Date;
    periodEndDate?: Date;
  }>;
  
  // 자기관찰 데이터
  selfObservation?: {
    observationName: string;
    observationDate: string;
    observationRows: Array<{
      time: string;
      content: string;
      satisfaction: string;
      obstacles: string;
      improvements: string;
    }>;
  };
  
  // 전략적 과목 선택 데이터
  strategicSubjects?: {
    mainSubjects?: Array<{
      subject: string;
      totalScore: number;
      studyTime: string;
      studyMethod: string;
    }>;
    otherSubjects?: Array<{
      subject: string;
      studyTime: string;
      studyMethod: string;
    }>;
  };
  
  // 프로젝트 계획 데이터
  projectPlanning?: {
    projectName: string;
    projectGoal: string;
    strategy: string;
    projectGoals: Array<{
      goal: string;
      method: string;
      period: string;
    }>;
    studyPlans: Array<{
      subject: string;
      goal: string;
      method: string;
      period: string;
    }>;
  };
  
  // 고정 시간표 관리 데이터
  fixedSchedule?: {
    scheduleName: string;
    startDate: string;
    endDate: string;
    timeSlots: Array<{
      day: string;
      startTime: string;
      endTime: string;
      activity: string;
      // category: string; // 제거된 필드
    }>;
    netStudyTime?: {
      monday: number;
      tuesday: number;
      wednesday: number;
      thursday: number;
      friday: number;
      saturday: number;
      sunday: number;
    };
    fixedTimeChecks: Array<{
      timeSlot: string;
      monday: boolean;
      tuesday: boolean;
      wednesday: boolean;
      thursday: boolean;
      friday: boolean;
      saturday: boolean;
      sunday: boolean;
    }>;
  };
}

// 프론트엔드와 동일한 구조로 맞춤
export interface GeneratedLearningRoadmap {
  studyPeriods: Array<{
    type: '가용시간' | '공부시간';
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
    totalSubjectGoal: string;
    overallSubjectGoal: string;
  }>;
  
  subjectStudies: Array<{
    subject: string;
    studyContent: string; // 교재명
    studyAmount: string; // 쪽/시/회
    studyTime: string;
    dailyGoal: string;
    studyDate: string; // 학습 날짜
  }>;
  
  studyPlans: Array<{
    plan: string; // 계획
    expectedTime: string; // 예상시기
    focusItems: string; // 중점 사항
    achievementStrategy: string; // 달성 전략
    thingsToGiveUp: string; // 내가 버려야 할 것들
  }>;
}

/**
 * Gemini API를 사용하여 학습 로드맵 자동 생성
 */
export async function generateLearningRoadmap(
  input: LearningRoadmapInput
): Promise<GeneratedLearningRoadmap> {
  const prompt = createRoadmapPrompt(input);
  
  try {
    // Google AI SDK 초기화
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      generationConfig: {
        temperature: 0.3,
        topK: 20,
        topP: 0.9,
        maxOutputTokens: 32768,
        candidateCount: 1,
      },
      systemInstruction: "You are a study planner. Generate a detailed learning roadmap in JSON format. Always respond in Korean."
    });

    console.log('[학습로드맵] 프롬프트 전송 중...');
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const generatedText = response.text();
    
    console.log('[학습로드맵] AI 응답 길이:', generatedText?.length || 0);
    
    if (!generatedText || generatedText.trim().length === 0) {
      console.warn('[학습로드맵] AI 빈 응답 - 폴백 사용');
      return generateFallbackRoadmap(input);
    }

    // JSON 응답 파싱 시도
    try {
      const cleanedText = extractJSONFromResponse(generatedText);
      console.log('[학습로드맵] JSON 파싱 시도...');
      
      // JSON 문법 오류 복구 시도
      let repairedJson = cleanedText;
      
      // 일반적인 JSON 오류 패턴들 복구
      if (!repairedJson.trim().endsWith('}')) {
        // 불완전한 JSON 복구 시도
        const openBraces = (repairedJson.match(/\{/g) || []).length;
        const closeBraces = (repairedJson.match(/\}/g) || []).length;
        const missingBraces = openBraces - closeBraces;
        
        if (missingBraces > 0) {
          repairedJson = repairedJson + '}'.repeat(missingBraces);
          console.log('[학습로드맵] JSON 복구: 누락된 괄호', missingBraces, '개 추가');
        }
      }
      
      // 마지막 쉼표 제거
      repairedJson = repairedJson.replace(/,(\s*[}\]])/g, '$1');
      
      const parsedData = JSON.parse(repairedJson);
      console.log('[학습로드맵] JSON 파싱 성공');
      
      // 데이터 검증 및 수정
      const validatedData = validateAndFixGeneratedData(parsedData);
      return validatedData as GeneratedLearningRoadmap;
    } catch (parseError) {
      console.error('[학습로드맵] JSON 파싱 실패:', parseError);
      console.log('[학습로드맵] 원본 응답 (처음 500자):', generatedText.substring(0, 500));
      return generateFallbackRoadmap(input);
    }

  } catch (error) {
    console.error('[학습로드맵] AI 생성 중 오류:', error);
    return generateFallbackRoadmap(input);
  }
}

/**
 * 학습 로드맵 생성 프롬프트 작성
 */
function createRoadmapPrompt(input: LearningRoadmapInput): string {
  // 항상 오늘부터 한 달 계산
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  
  // 한 달 후 날짜 계산
  const oneMonthLater = new Date(today);
  oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
  const endDateStr = oneMonthLater.toISOString().split('T')[0];
  
  const studySubjectsText = input.studySubjects?.map(s => 
    `- ${s.subject} (교재: ${s.textbook}, 목적: ${s.purpose}, 우선순위: ${s.priority}, 주간시간: ${s.weeklyHours}시간)`
  ).join('\n') || '정보 없음';

  const selfObservationText = input.selfObservation ? 
    `관찰명: ${input.selfObservation.observationName}\n날짜: ${input.selfObservation.observationDate}\n시간대별 기록:\n${
      input.selfObservation.observationRows.map(row => 
        `  ${row.time} - ${row.content} (만족도: ${row.satisfaction}, 저해요인: ${row.obstacles})`
      ).join('\n')
    }` : '정보 없음';

  const strategicSubjectsText = input.strategicSubjects ? 
    `주요 과목: ${input.strategicSubjects.mainSubjects?.map(s => `${s.subject}(${s.totalScore}점)`).join(', ') || '없음'}\n기타 과목: ${input.strategicSubjects.otherSubjects?.map(s => s.subject).join(', ') || '없음'}` 
    : '정보 없음';

  const projectPlanningText = input.projectPlanning ?
    `프로젝트명: ${input.projectPlanning.projectName}\n목표: ${input.projectPlanning.projectGoal}\n전략: ${input.projectPlanning.strategy}\n학습 계획 과목들: ${input.projectPlanning.studyPlans.map(p => p.subject).join(', ')}`
    : '정보 없음';

  const fixedScheduleText = input.fixedSchedule ? 
    `스케줄명: ${input.fixedSchedule.scheduleName}\n기간: ${todayStr} ~ ${endDateStr} (오늘부터 한 달)\n\n고정 활동들:\n${
      input.fixedSchedule.timeSlots.map(slot => 
        `  ${slot.day} ${slot.startTime}-${slot.endTime}: ${slot.activity}`
      ).join('\n')
    }\n\n주간 순공시간 (실제 학습 가능 시간):\n${
      input.fixedSchedule.netStudyTime ? 
        `  월: ${input.fixedSchedule.netStudyTime.monday}시간, 화: ${input.fixedSchedule.netStudyTime.tuesday}시간, 수: ${input.fixedSchedule.netStudyTime.wednesday}시간, 목: ${input.fixedSchedule.netStudyTime.thursday}시간, 금: ${input.fixedSchedule.netStudyTime.friday}시간, 토: ${input.fixedSchedule.netStudyTime.saturday}시간, 일: ${input.fixedSchedule.netStudyTime.sunday}시간` 
        : '순공시간 정보 없음'
    }\n\n고정시간 체크 (변경 불가능한 시간대들):\n${
      input.fixedSchedule.fixedTimeChecks.map(check => 
        `  ${check.timeSlot}: ${['월', '화', '수', '목', '금', '토', '일']
          .filter((day, i) => [check.monday, check.tuesday, check.wednesday, check.thursday, check.friday, check.saturday, check.sunday][i])
          .join(', ')}`
      ).filter(line => !line.endsWith(': ')).join('\n') // 체크된 요일이 있는 것만 표시
    }` : '정보 없음';

  return `
오늘(${todayStr})부터 한 달 후(${endDateStr})까지의 학습 로드맵을 생성해주세요.

학습자 데이터:

1. 학습 현황:
${studySubjectsText}

2. 자기 관찰 분석:
${selfObservationText}

3. 전략적 과목 선택:
${strategicSubjectsText}

4. 프로젝트 계획:
${projectPlanningText}

5. 고정 시간표 관리 (중요 - 학습시간 계획의 기준):
${fixedScheduleText}

위 데이터를 종합적으로 분석하여 다음 JSON 형식으로 학습 로드맵을 생성해주세요. 반드시 유효한 JSON 형식만 출력하고, 다른 설명은 포함하지 마세요:

{
  "studyPeriods": [
    {
      "type": "가용시간",
      "monday": "08:00-22:00",
      "tuesday": "08:00-22:00",
      "wednesday": "08:00-22:00",
      "thursday": "08:00-22:00",
      "friday": "08:00-22:00",
      "saturday": "09:00-23:00",
      "sunday": "09:00-23:00",
      "totalSubjectGoal": "85",
      "overallSubjectGoal": "80"
    },
    {
      "type": "공부시간",
      "monday": "19:00-22:00",
      "tuesday": "19:00-21:00", 
      "wednesday": "19:00-22:00",
      "thursday": "19:00-21:00",
      "friday": "19:00-22:00",
      "saturday": "14:00-18:00",
      "sunday": "14:00-17:00",
      "totalSubjectGoal": "90",
      "overallSubjectGoal": "85"
    }
  ],
  "subjectStudies": [
    {
      "subject": "수학",
      "studyContent": "중등수학 2-1 함수와 그래프",
      "studyAmount": "30페이지",
      "studyTime": "19:00-21:00",
      "dailyGoal": "함수의 기본 개념 이해",
      "studyDate": "${todayStr}"
    }
  ],
  "studyPlans": [
    {
      "plan": "구체적인 학습 계획",
      "expectedTime": "예상 완료 시기",
      "focusItems": "집중해야 할 핵심 사항들",
      "achievementStrategy": "목표 달성을 위한 구체적 전략",
      "thingsToGiveUp": "목표 달성을 위해 포기해야 할 것들"
    }
  ]
}

생성 지침:
- **고정 시간표 데이터를 반드시 활용하세요**:
  • 순공시간 데이터를 기반으로 각 요일의 실제 학습 가능 시간을 계산하세요
  • 고정시간 체크된 시간대는 변경할 수 없으므로 피해서 계획하세요
  • 고정 활동들과 겹치지 않도록 학습 시간을 배정하세요
- 학습자가 입력한 과목들을 우선적으로 활용하세요
- 우선순위가 높은 과목에 더 많은 시간을 배정하세요
- 자기관찰 결과에서 나타난 문제점을 개선할 수 있는 계획을 포함하세요
- **"가용시간" 행**: 고정 활동을 제외한 전체 사용 가능 시간 범위를 각 요일별 하나의 시간대로 설정 (예: "08:00-22:00")
- **"공부시간" 행**: 순공시간을 기반으로 실제 학습에 집중할 시간을 각 요일별 하나의 시간대로 설정 (예: "19:00-22:00")  
- **기간**: 반드시 ${todayStr}부터 ${endDateStr}까지 한 달간의 계획을 생성하세요
- **시간 형식**: 모든 시간은 "HH:MM-HH:MM" 형식으로 작성 (예: "19:00-21:00")
- **과목별 학습 시간**: studyTime은 시간 범위로 작성 (예: "19:00-21:00")
- **날짜 형식**: studyDate는 ${todayStr}부터 ${endDateStr} 사이의 날짜로 YYYY-MM-DD 형식 사용
- **언어**: 모든 내용은 한국어로 작성
- studyPeriods는 정확히 2개 생성: type: "가용시간"과 type: "공부시간"
- totalSubjectGoal과 overallSubjectGoal은 숫자로 된 점수 (예: "85", "90")
- subjectStudies는 오늘부터 한 달간의 학습 계획으로 최소 3-4개 생성
- studyPlans는 오늘부터 한 달간의 계획으로 최소 3-4개 생성
`;
}

/**
 * AI 응답에서 JSON 부분만 추출
 */
function extractJSONFromResponse(response: string): string {
  // JSON 블록을 찾아서 추출
  const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || 
                   response.match(/```\n([\s\S]*?)\n```/) ||
                   response.match(/\{[\s\S]*\}/);
  
  if (jsonMatch) {
    return jsonMatch[1] || jsonMatch[0];
  }
  
  // JSON 형태가 아닌 경우 전체 응답 반환
  return response.trim();
}

/**
 * AI 생성 데이터 검증 및 수정
 */
function validateAndFixGeneratedData(data: any): any {
  console.log('원본 AI 생성 데이터:', JSON.stringify(data, null, 2));
  
  // studyPeriods 검증 및 수정
  if (!data.studyPeriods || !Array.isArray(data.studyPeriods)) {
    console.warn('studyPeriods가 없거나 배열이 아닙니다. 기본값 사용.');
    data.studyPeriods = [];
  }
  
  // studyPeriods가 정확히 2개가 아니거나 타입이 잘못된 경우 수정
  const hasValidAvailableTime = data.studyPeriods.some((period: any) => period.type === "가용시간");
  const hasValidStudyTime = data.studyPeriods.some((period: any) => period.type === "공부시간");
  
  if (!hasValidAvailableTime || !hasValidStudyTime || data.studyPeriods.length !== 2) {
    console.warn('studyPeriods 구조가 올바르지 않습니다. 수정합니다.');
    
    // 기본 템플릿으로 교체
    data.studyPeriods = [
      {
        type: "가용시간",
        totalSubjectGoal: "85",
        overallSubjectGoal: "90",
        schedule: {
          monday: "오전 2시간, 오후 3시간",
          tuesday: "오전 2시간, 오후 3시간",
          wednesday: "오전 2시간, 오후 2시간",
          thursday: "오전 2시간, 오후 3시간",
          friday: "오전 2시간, 오후 2시간",
          saturday: "오전 3시간, 오후 4시간",
          sunday: "오전 2시간, 복습 2시간"
        }
      },
      {
        type: "공부시간",
        totalSubjectGoal: "80",
        overallSubjectGoal: "85",
        schedule: {
          monday: "핵심 과목 집중 학습 3시간",
          tuesday: "문제 풀이 및 복습 3시간",
          wednesday: "새로운 단원 학습 2시간",
          thursday: "응용 문제 해결 3시간",
          friday: "주간 복습 및 정리 2시간",
          saturday: "심화 학습 및 프로젝트 4시간",
          sunday: "전체 복습 및 다음 주 준비 2시간"
        }
      }
    ];
  }
  
  console.log('검증 후 데이터:', JSON.stringify(data, null, 2));
  return data;
}

/**
 * AI 생성 실패 시 기본 템플릿 로드맵 생성
 */
function generateFallbackRoadmap(input: LearningRoadmapInput): GeneratedLearningRoadmap {
  const mainSubjects = input.studySubjects?.slice(0, 3) || [];
  
  // 오늘부터 시작하는 날짜들 생성
  const today = new Date();
  const formatDate = (date: Date) => date.toISOString().split('T')[0];
  
  const getStudyDate = (daysOffset: number) => {
    const date = new Date(today);
    date.setDate(date.getDate() + daysOffset);
    return formatDate(date);
  };
  
  return {
    studyPeriods: [
      {
        type: "가용시간",
        monday: "08:00-22:00",
        tuesday: "08:00-22:00", 
        wednesday: "08:00-21:00",
        thursday: "08:00-22:00",
        friday: "08:00-21:00",
        saturday: "09:00-23:00",
        sunday: "09:00-22:00",
        totalSubjectGoal: "88",
        overallSubjectGoal: "92"
      },
      {
        type: "공부시간",
        monday: "19:00-22:00",
        tuesday: "19:00-22:00",
        wednesday: "19:00-21:00", 
        thursday: "19:00-22:00",
        friday: "19:00-21:00",
        saturday: "14:00-18:00",
        sunday: "14:00-16:00",
        totalSubjectGoal: "83",
        overallSubjectGoal: "87"
      }
    ],
    subjectStudies: mainSubjects.map((subject, index) => ({
      subject: subject.subject,
      studyContent: `${subject.textbook} 교재를 활용한 ${subject.purpose} 달성`,
      studyAmount: `주 ${subject.weeklyHours}시간 학습`,
      studyTime: index === 0 ? "19:00-21:00" : index === 1 ? "14:00-16:00" : "16:00-18:00",
      dailyGoal: `${subject.subject} 분야 핵심 개념 이해 및 문제 해결 능력 향상`,
      studyDate: getStudyDate(index)
    })).concat([
      {
        subject: "종합 복습",
        studyContent: "전체 과목 통합 복습 및 연관성 학습",
        studyAmount: "주 5시간",
        studyTime: "20:00-21:00",
        dailyGoal: "과목간 연계성 이해 및 종합적 사고력 향상",
        studyDate: getStudyDate(3)
      }
    ]),
    studyPlans: [
      {
        plan: "체계적인 일일 학습 루틴 구축",
        expectedTime: "2주 내 정착",
        focusItems: "고정된 학습 시간 확보, 집중력 향상 기법 적용, 규칙적인 복습 습관",
        achievementStrategy: "매일 같은 시간에 학습 시작, 25분 집중-5분 휴식 사이클 적용, 학습 일지 작성",
        thingsToGiveUp: "불필요한 SNS 시간, 목적 없는 인터넷 서핑, 늦은 취침 습관"
      },
      {
        plan: "주요 과목별 심화 학습 전략 수립",
        expectedTime: "1개월 내 완성",
        focusItems: "과목별 특성에 맞는 학습법 개발, 약점 보완 계획, 장기 목표 설정",
        achievementStrategy: "과목별 학습법 연구 및 적용, 정기적인 실력 점검, 멘토링 활용",
        thingsToGiveUp: "비효율적인 암기 위주 학습, 계획 없는 무작정 공부, 완벽주의적 사고"
      },
      {
        plan: "메타인지 능력 향상을 통한 학습 효율성 증대",
        expectedTime: "지속적 개선",
        focusItems: "학습 과정 성찰, 효과적인 학습법 발견, 자기주도적 학습 능력",
        achievementStrategy: "주간 학습 회고 실시, 다양한 학습법 실험, 학습 성과 분석",
        thingsToGiveUp: "수동적인 학습 태도, 결과만 중시하는 사고, 타인과의 무의미한 비교"
      }
    ]
  };
}