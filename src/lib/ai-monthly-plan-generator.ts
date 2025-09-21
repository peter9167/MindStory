// AI 월간 계획 생성기
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface MonthlyPlanInput {
  // 학습 현황 데이터
  studySubjects?: Array<{
    subject: string;
    textbook: string;
    purpose: string;
    priority: string;
    weeklyHours: number;
    periodStartDate?: Date;
    periodEndDate?: Date;
  }>;
  
  // 전략 과목 데이터
  strategicSubjects?: Array<{
    subjectName: string;
    targetScore: string;
    grade: string;
    resources: string;
  }>;
  
  // 학습 로드맵 데이터
  learningRoadmap?: {
    subjectStudies?: Array<{
      subject: string;
      studyContent: string;
      studyAmount: string;
      studyTime: string;
      dailyGoal: string;
      studyDate: string;
    }>;
  };
  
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
  
  // 선택된 월
  selectedMonth?: string; // YYYY-MM 형식
  
  // 기존 주차별 계획
  existingWeeklyPlans?: Array<{
    id: string;
    weekLabel: string;
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  }>;
}

export interface GeneratedMonthlyPlan {
  events: Array<{
    id: string;
    title: string;
    date: string;
    description?: string;
    backgroundColor?: string;
    borderColor?: string;
    dailyPlan?: {
      attitude: {
        preview: { checked: boolean; startTime: string; endTime: string };
        note: { checked: boolean; startTime: string; endTime: string };
        review: { checked: boolean; startTime: string; endTime: string };
        understand: { checked: boolean; startTime: string; endTime: string };
        remember: { checked: boolean; startTime: string; endTime: string };
        media: { checked: boolean; startTime: string; endTime: string };
      };
      subjects: Array<{
        id: string;
        subject: string;
        content: string;
      }>;
      meta: string;
    };
  }>;
  weeklyPlans: Array<{
    id: string;
    weekLabel: string;
    startDate?: string;
    endDate?: string;
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
    sunday: string;
  }>;
}

/**
 * GEMINI API를 사용하여 월간 계획 생성
 */
export async function generateMonthlyPlan(
  input: MonthlyPlanInput
): Promise<GeneratedMonthlyPlan> {
  const prompt = createMonthlyPlanPrompt(input);
  
  // 재시도 설정
  const MAX_RETRIES = 3;
  const RETRY_DELAY_MS = 2000; // 2초
  
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      console.log(`Gemini API 호출 시도 ${attempt}/${MAX_RETRIES}`);
      
      // Initialize Google AI SDK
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
        systemInstruction: "You are a study planner. Generate a detailed monthly study plan in JSON format."
      });

      console.log('Prompt length:', prompt.length);
      console.log('Prompt preview:', prompt.substring(0, 200));
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      
      console.log('Response candidates:', response.candidates?.length);
      console.log('Finish reason:', response.candidates?.[0]?.finishReason);
      
      if (!response.candidates || !response.candidates[0]) {
        throw new Error('Gemini API 응답 형식이 올바르지 않습니다.');
      }

      // Debug the full response structure
      console.log('Full response structure:');
      console.log('- candidates length:', response.candidates?.length);
      console.log('- candidate 0:', response.candidates?.[0]);
      console.log('- content:', response.candidates?.[0]?.content);
      console.log('- parts:', response.candidates?.[0]?.content?.parts);
      
      let generatedText = '';
      
      // Check if there are multiple parts (thinking + actual response)
      const candidate = response.candidates?.[0];
      if (candidate?.content?.parts) {
        console.log('Parts found:', candidate.content.parts.length);
        for (let i = 0; i < candidate.content.parts.length; i++) {
          const part = candidate.content.parts[i];
          console.log(`Part ${i}:`, part);
          if (part.text) {
            generatedText += part.text;
          }
        }
      }
      
      console.log('Generated text length:', generatedText?.length);
      console.log('Generated text preview:', generatedText?.substring(0, 200));
      
      if (!generatedText || generatedText.trim().length === 0) {
        console.error('Still empty after checking all parts');
        throw new Error('AI가 빈 응답을 반환했습니다.');
      }
      
      console.log('=== AI 원본 응답 ===');
      console.log(generatedText.substring(0, 500)); // 처음 500자만 출력
      
      if (!generatedText || generatedText.trim().length === 0) {
        throw new Error('AI가 빈 응답을 반환했습니다.');
      }

      // JSON 응답 파싱 시도 (여러 방법으로 시도)
      try {
        let parsedData;
        const cleanedText = extractJSONFromResponse(generatedText);
        console.log('=== 추출된 JSON 텍스트 ===');
        console.log(cleanedText.substring(0, 500));
        
        try {
          // 첫 번째 시도: 그대로 파싱
          parsedData = JSON.parse(cleanedText);
        } catch (firstError) {
          try {
            // 두 번째 시도: 잘못된 쉼표 제거
            const fixedText = cleanedText.replace(/,\s*([}\]])/g, '$1').replace(/,\s*,/g, ',');
            parsedData = JSON.parse(fixedText);
          } catch (secondError) {
            try {
              // 세 번째 시도: 마지막 쉼표 제거
              const trimmedText = cleanedText.replace(/,(\s*[}\]])/g, '$1');
              parsedData = JSON.parse(trimmedText);
            } catch (thirdError) {
              try {
                // 네 번째 시도: _comment 필드 제거
                const noCommentText = cleanedText.replace(/"_comment"\s*:\s*"[^"]*"\s*,?/g, '');
                const cleanNoComment = noCommentText.replace(/,\s*([}\]])/g, '$1');
                parsedData = JSON.parse(cleanNoComment);
              } catch (fourthError) {
                try {
                  // 다섯 번째 시도: 잘린 JSON 복구
                  console.log('잘린 JSON 복구 시도');
                  let repairedJson = cleanedText;
                  
                  // 끝부분의 incomplete 내용들 정리
                  if (repairedJson.includes('"tasks": ["주간 어휘/표현 복습 (30분)", "미니 테스트 및 오답 확인 (30분)"],')) {
                    // 특정 패턴에서 자른 경우 적절히 닫기
                    const lastCompleteTaskIndex = repairedJson.lastIndexOf('"]');
                    if (lastCompleteTaskIndex > -1) {
                      repairedJson = repairedJson.substring(0, lastCompleteTaskIndex + 2);
                    }
                  }
                  
                  // 마지막이 incomplete string이면 닫아주기
                  const patterns = ['"notes": ', '"tasks": [', '"pages": "', '"chapter": "'];
                  for (const pattern of patterns) {
                    if (repairedJson.endsWith(pattern)) {
                      if (pattern.includes('[')) {
                        repairedJson += '[""]';
                      } else {
                        repairedJson += '""';
                      }
                      break;
                    }
                  }
                  
                  // weeklyPlans 추가 (없으면)
                  if (!repairedJson.includes('"weeklyPlans"')) {
                    // events 배열 닫고 weeklyPlans 추가
                    const eventsEndIndex = repairedJson.lastIndexOf('}');
                    if (eventsEndIndex > -1) {
                      repairedJson = `${repairedJson.substring(0, eventsEndIndex + 1)  
                        }], "weeklyPlans": [{"id": "week-1", "weekLabel": "1주차", "monday": "수학", "tuesday": "영어", "wednesday": "복습", "thursday": "문제풀이", "friday": "정리", "saturday": "프로젝트", "sunday": "휴식"}]`;
                    }
                  }
                  
                  // 열린 객체들 닫기
                  const openBraces = (repairedJson.match(/\{/g) || []).length;
                  const closeBraces = (repairedJson.match(/\}/g) || []).length;
                  const openArrays = (repairedJson.match(/\[/g) || []).length;
                  const closeArrays = (repairedJson.match(/\]/g) || []).length;
                  
                  // 누락된 닫기 괄호들 추가
                  for (let i = 0; i < openBraces - closeBraces; i++) {
                    repairedJson += '}';
                  }
                  for (let i = 0; i < openArrays - closeArrays; i++) {
                    repairedJson += ']';
                  }
                  
                  console.log('복구된 JSON 길이:', repairedJson.length);
                  console.log('복구된 JSON 끝부분:', repairedJson.slice(-200));
                  
                  parsedData = JSON.parse(repairedJson);
                } catch (fifthError) {
                  console.error('JSON 파싱 완전 실패, fallback 사용:', fifthError);
                  console.error('원본 텍스트 처음 2000자:');
                  console.error(cleanedText.substring(0, 2000));
                  
                  // 재시도가 남아있으면 예외를 throw해서 다시 시도
                  if (attempt < MAX_RETRIES) {
                    throw new Error('JSON 파싱 실패, 재시도 필요');
                  }
                  return generateFallbackMonthlyPlan(input);
                }
              }
            }
          }
        }
        
        // 데이터 검증 및 수정
        const validatedData = validateAndFixGeneratedData(parsedData, input);
        return validatedData as GeneratedMonthlyPlan;
      } catch (parseError) {
        console.error('AI 응답 파싱 실패:', parseError);
        
        // 재시도가 남아있으면 예외를 throw해서 다시 시도
        if (attempt < MAX_RETRIES) {
          throw parseError;
        }
        return generateFallbackMonthlyPlan(input);
      }
    } catch (error) {
      console.error(`AI 월간 계획 생성 중 오류 (시도 ${attempt}/${MAX_RETRIES}):`, error);
      
      // 마지막 시도에서 실패하면 fallback 사용
      if (attempt === MAX_RETRIES) {
        console.error('모든 재시도 실패, fallback 데이터 사용');
        return generateFallbackMonthlyPlan(input);
      }
      
      // 재시도를 위해 계속 진행
      console.log(`${RETRY_DELAY_MS * attempt}ms 후 재시도합니다...`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * attempt));
    }
  }
  
  // 이 지점에 도달하면 안 되지만, 안전을 위해 fallback 반환
  console.error('예상치 못한 상황: fallback 데이터 사용');
  return generateFallbackMonthlyPlan(input);
}

/**
 * 월간 계획 생성 프롬프트 작성
 */
function createMonthlyPlanPrompt(input: MonthlyPlanInput): string {
  // 항상 오늘부터 한 달 계산
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const [year, month, day] = todayStr.split('-');
  
  // 한 달 후 날짜 계산
  const oneMonthLater = new Date(today);
  oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
  const endDateStr = oneMonthLater.toISOString().split('T')[0];
  
  // 주차별 날짜 범위 계산 (오늘부터 한 달간)
  const weekRanges = [];
  const currentDate = new Date(today);
  let weekNumber = 1;
  
  while (currentDate <= oneMonthLater) {
    const weekStart = new Date(currentDate);
    const weekEnd = new Date(currentDate);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    if (weekEnd > oneMonthLater) {
      weekEnd.setTime(oneMonthLater.getTime());
    }
    
    weekRanges.push({
      weekNumber,
      start: weekStart.toISOString().split('T')[0],
      end: weekEnd.toISOString().split('T')[0]
    });
    
    currentDate.setDate(currentDate.getDate() + 7);
    weekNumber++;
  }
  
  const studySubjectsText = input.studySubjects?.map(s => 
    `- ${s.subject} (교재: ${s.textbook}, 목적: ${s.purpose}, 우선순위: ${s.priority}, 주간시간: ${s.weeklyHours}시간, 기간: ${s.periodStartDate ? s.periodStartDate.toLocaleDateString() : ''} ~ ${s.periodEndDate ? s.periodEndDate.toLocaleDateString() : ''})`
  ).join('\n') || '정보 없음';

  const selfObservationText = input.selfObservation ? 
    `관찰명: ${input.selfObservation.observationName}\n날짜: ${input.selfObservation.observationDate}\n시간대별 기록:\n${
      input.selfObservation.observationRows.map(row => 
        `  ${row.time} - ${row.content} (만족도: ${row.satisfaction}, 저해요인: ${row.obstacles})`
      ).join('\n')
    }` : '정보 없음';

  const strategicSubjectsText = input.strategicSubjects ? 
    input.strategicSubjects.map(s => `${s.subjectName}: 목표 ${s.targetScore}점, ${s.resources} 활용`).join('\n')
    : '정보 없음';

  const projectPlanningText = input.projectPlanning ?
    `프로젝트명: ${input.projectPlanning.projectName}\n목표: ${input.projectPlanning.projectGoal}\n전략: ${input.projectPlanning.strategy}\n학습 계획 과목들: ${input.projectPlanning.studyPlans.map(p => p.subject).join(', ')}`
    : '정보 없음';

  const fixedScheduleText = input.fixedSchedule ? 
    `스케줄명: ${input.fixedSchedule.scheduleName}\n기간: ${input.fixedSchedule.startDate} ~ ${input.fixedSchedule.endDate}\n\n고정 활동들:\n${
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

  const learningRoadmapText = input.learningRoadmap?.subjectStudies ? 
    input.learningRoadmap.subjectStudies.map(s => 
      `- ${s.subject}: ${s.studyContent}, ${s.dailyGoal} (${s.studyTime})`
    ).join('\n') : '정보 없음';

  const existingWeeklyPlansText = input.existingWeeklyPlans && input.existingWeeklyPlans.length > 0 ? 
    input.existingWeeklyPlans.map(plan => 
      `- ${plan.weekLabel}: 월(${plan.monday}) 화(${plan.tuesday}) 수(${plan.wednesday}) 목(${plan.thursday}) 금(${plan.friday}) 토(${plan.saturday}) 일(${plan.sunday})`
    ).join('\n') : '기존 계획 없음';

  // 오늘부터 한 달 기간
  const dateRange = `${todayStr} ~ ${endDateStr}`;

  return `오늘(${todayStr})부터 한 달 후(${endDateStr})까지의 학습 계획을 생성해주세요.

학습 데이터 (과목별 학습): ${studySubjectsText}
전략 과목: ${strategicSubjectsText}
고정 시간표: ${fixedScheduleText}

중요: 일일 학습 계획의 dailyPlan.subjects는 위의 "과목별 학습" 데이터에 있는 과목들만 사용하세요.
각 과목의 교재, 목적, 우선순위를 참고하여 구체적인 학습 내용을 작성하세요.

다음 JSON 구조로 정확히 반환하세요:
{
  "events": [
    {
      "id": "weekly-1",
      "title": "[1주차]",
      "date": "${todayStr}",
      "backgroundColor": "#10b981",
      "extendedProps": {"weekIndex": 1, "isWeeklyPlan": true}
    },
    {
      "id": "daily-1",
      "title": "일일 학습",
      "date": "${todayStr}",
      "backgroundColor": "#3b82f6",
      "dailyPlan": {
        "attitude": {
          "preview": {"checked": true, "startTime": "18:00", "endTime": "18:30"},
          "note": {"checked": true, "startTime": "18:30", "endTime": "20:00"},
          "review": {"checked": true, "startTime": "20:00", "endTime": "20:30"},
          "understand": {"checked": false, "startTime": "", "endTime": ""},
          "remember": {"checked": false, "startTime": "", "endTime": ""},
          "media": {"checked": false, "startTime": "", "endTime": ""}
        },
        "subjects": [
          {"id": "1", "subject": "[과목별 학습에 있는 과목명]", "content": "[해당 과목의 교재와 목적에 맞는 구체적 학습 내용]"},
          {"id": "2", "subject": "[과목별 학습에 있는 과목명]", "content": "[해당 과목의 교재와 목적에 맞는 구체적 학습 내용]"}
        ],
        "meta": "우선순위가 높은 과목 중심 학습"
      }
    }
  ],
  "weeklyPlans": [
    {
      "id": "week-1",
      "weekLabel": "1주차",
      "monday": "[과목별 학습 과목 중심]",
      "tuesday": "[과목별 학습 과목 중심]",
      "wednesday": "[과목별 학습 과목 복습]",
      "thursday": "[과목별 학습 과목 중심]",
      "friday": "[과목별 학습 과목 정리]",
      "saturday": "[과목별 학습 과목 심화]",
      "sunday": "휴식 및 복습"
    }
  ]
}

주의사항:
1. dailyPlan.subjects에는 반드시 사용자가 입력한 "과목별 학습" 데이터의 과목들만 포함
2. 각 과목의 교재명과 학습 목적을 참고하여 구체적인 학습 내용 작성
3. 우선순위가 높은 과목은 더 자주 배치
4. ${todayStr}부터 ${endDateStr}까지 매일 일일 학습 계획 생성
5. 주말은 복습과 심화 학습 위주로 구성`;
}

/**
 * JSON 응답 추출 (개선된 버전)
 */
function extractJSONFromResponse(response: string): string {
  console.log('=== 전체 AI 응답 ===');
  console.log(response);
  
  // 1. 코드 블록 내 JSON 찾기
  const codeBlockMatch = response.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (codeBlockMatch) {
    console.log('코드 블록에서 JSON 추출');
    return codeBlockMatch[1].trim();
  }
  
  // 2. 전체 응답에서 가장 큰 JSON 객체 찾기
  let braceCount = 0;
  let start = -1;
  const end = -1;
  let maxEnd = -1;
  
  for (let i = 0; i < response.length; i++) {
    if (response[i] === '{') {
      if (start === -1) start = i;
      braceCount++;
    } else if (response[i] === '}') {
      braceCount--;
      if (braceCount === 0 && start !== -1) {
        maxEnd = i;
        // 계속 찾아서 가장 긴 JSON을 찾음
      }
    }
  }
  
  if (start !== -1 && maxEnd !== -1) {
    console.log('긴 JSON 객체 추출');
    return response.substring(start, maxEnd + 1).trim();
  }
  
  // 3. 부분적으로 잘린 JSON 처리 시도
  const partialMatch = response.match(/\{[\s\S]*/);
  if (partialMatch) {
    let partialJson = partialMatch[0];
    // 기본적인 닫기 처리
    const openBraces = (partialJson.match(/\{/g) || []).length;
    const closeBraces = (partialJson.match(/\}/g) || []).length;
    
    if (openBraces > closeBraces) {
      // 누락된 닫기 괄호 추가
      const missing = openBraces - closeBraces;
      partialJson += `\n${  '}'.repeat(missing)}`;
      console.log('부분 JSON 복구 시도:', missing, '개 괄호 추가');
      return partialJson;
    }
  }
  
  // 4. 전체 응답 반환
  console.log('전체 응답 반환');
  return response.trim();
}

/**
 * AI 생성 데이터 검증 및 수정
 */
function validateAndFixGeneratedData(data: any, input: MonthlyPlanInput): any {
  console.log('원본 AI 생성 월간 계획:', JSON.stringify(data, null, 2));
  
  // events 검증
  if (!data.events || !Array.isArray(data.events)) {
    console.warn('events가 없거나 배열이 아닙니다. 기본값 사용.');
    data.events = [];
  }
  
  // weeklyPlans 검증
  if (!data.weeklyPlans || !Array.isArray(data.weeklyPlans)) {
    console.warn('weeklyPlans가 없거나 배열이 아닙니다. 기본값 사용.');
    data.weeklyPlans = [];
  }
  
  // events가 비어있으면 기본 이벤트 생성 (오늘부터 한 달)
  if (data.events.length === 0) {
    const today = new Date();
    const oneMonthLater = new Date(today);
    oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
    
    // 샘플 이벤트 추가
    data.events = generateSampleEvents(today, oneMonthLater, input);
  }
  
  // weeklyPlans가 비어있으면 기본 주차 계획 생성 (오늘부터 한 달)
  if (data.weeklyPlans.length === 0) {
    const today = new Date();
    const oneMonthLater = new Date(today);
    oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
    
    data.weeklyPlans = generateWeeklyPlans(today, oneMonthLater, input);
  }
  
  console.log('검증 후 월간 계획:', JSON.stringify(data, null, 2));
  return data;
}

/**
 * 샘플 이벤트 생성 (주차별 계획 버튼 + 일일 학습 계획)
 */
function generateSampleEvents(startDate: Date, endDate: Date, input: MonthlyPlanInput): any[] {
  const events = [];
  
  // 학습 기간 설정 (고정 시간표가 있으면 그 기간 사용, 없으면 오늘부터 한 달)
  let studyStartDate: Date;
  let studyEndDate: Date;
  
  if (input.fixedSchedule?.startDate && input.fixedSchedule?.endDate) {
    studyStartDate = new Date(input.fixedSchedule.startDate);
    studyEndDate = new Date(input.fixedSchedule.endDate);
  } else {
    studyStartDate = new Date(startDate);
    studyEndDate = new Date(endDate);
  }
  
  // 1. 먼저 주차별 계획 버튼 생성 (에메랄드색) - 학습 기간 내에서만
  const totalDays = Math.ceil((studyEndDate.getTime() - studyStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const weekCount = Math.ceil(totalDays / 7);
  
  for (let week = 1; week <= weekCount; week++) {
    const groupId = `weekly-group-${Date.now()}-${week}`;
    
    // 주차별 날짜 계산 - 학습 기간 기준
    const weekStartDate = new Date(studyStartDate);
    weekStartDate.setDate(studyStartDate.getDate() + (week - 1) * 7);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekStartDate.getDate() + 6);
    
    // 학습 기간을 벗어나지 않도록 조정
    if (weekEndDate > studyEndDate) {
      weekEndDate.setTime(studyEndDate.getTime());
    }
    
    const startDateStr = weekStartDate.toISOString().split('T')[0];
    const endDateStr = weekEndDate.toISOString().split('T')[0];
    
    // 해당 주차의 모든 날짜에 동일한 주차별 계획 버튼 생성 (통합됨)
    const currentDate = new Date(weekStartDate);
    while (currentDate <= weekEndDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      events.push({
        id: `weekly-plan-${groupId}-${week}-${dateStr}`,
        title: `[${week}주차]`, // 통합된 주차 계획
        date: dateStr,
        description: `${week}주차 주간 학습 계획`,
        backgroundColor: '#10b981',
        borderColor: '#059669',
        extendedProps: {
          weekIndex: week,
          isWeeklyPlan: true,
          planGroup: groupId,
          totalWeeks: weekCount,
          originalTitle: `[${week}주차]`,
          originalDescription: `${week}주차 주간 학습 목표`,
          startDate: startDateStr,
          endDate: endDateStr
        }
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }
  }
  
  // 2. 일일 학습 계획 생성 (파란색)
  const subjects = input.studySubjects && input.studySubjects.length > 0 
    ? input.studySubjects 
    : [
        { subject: '수학', textbook: '기본 교재', purpose: '기초 실력 향상' },
        { subject: '영어', textbook: '기본 교재', purpose: '어휘력 증진' },
        { subject: '국어', textbook: '기본 교재', purpose: '독해력 향상' }
      ];
  
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];
  
  // 각 과목별로 주 2-3회 학습 일정 생성 (학습 기간 내에서만)
  subjects.forEach((subject, subjectIndex) => {
    const color = colors[subjectIndex % colors.length];
    
    // 학습 기간 전체에 걸쳐 균등하게 일정 생성 (월, 수, 금)
    const currentDate = new Date(studyStartDate);
    while (currentDate <= studyEndDate) {
      const dayOfWeek = currentDate.getDay();
      
      // 월(1), 수(3), 금(5)요일에만 일정 생성
      if ([1, 3, 5].includes(dayOfWeek)) {
        const dateStr = currentDate.toISOString().split('T')[0];
        events.push({
          id: `daily-plan-${Date.now()}-${Math.random()}`,
          title: `${subject.subject} 학습`,
          date: dateStr,
          description: '일일 학습 계획',
          backgroundColor: '#3b82f6', // 파란색 고정
          borderColor: '#2563eb',
          dailyPlan: {
              attitude: {
                preview: { checked: true, startTime: "18:00", endTime: "18:30" },
                note: { checked: true, startTime: "19:00", endTime: "20:00" },
                review: { checked: true, startTime: "21:00", endTime: "21:30" },
                understand: { checked: false, startTime: "", endTime: "" },
                remember: { checked: false, startTime: "", endTime: "" },
                media: { checked: false, startTime: "", endTime: "" }
              },
              subjects: [{
                id: `subject-${Date.now()}-${Math.random()}`,
                subject: subject.subject,
                content: `${subject.textbook || '교재'} 진도 학습`
              }],
              meta: `목표: ${subject.purpose || '학습 목표'}`
            }
          });
        }
      currentDate.setDate(currentDate.getDate() + 1);
    }
  });
  
  return events;
}

/**
 * 주차별 계획 생성
 */
function generateWeeklyPlans(startDate: Date, endDate: Date, input: MonthlyPlanInput): any[] {
  const plans = [];
  
  // 학습 기간 설정 (고정 시간표가 있으면 그 기간 사용, 없으면 오늘부터 한 달)
  let studyStartDate: Date;
  let studyEndDate: Date;
  
  if (input.fixedSchedule?.startDate && input.fixedSchedule?.endDate) {
    studyStartDate = new Date(input.fixedSchedule.startDate);
    studyEndDate = new Date(input.fixedSchedule.endDate);
  } else {
    studyStartDate = new Date(startDate);
    studyEndDate = new Date(endDate);
  }
  
  // 학습 과목이 없으면 기본 과목으로 생성
  const subjects = input.studySubjects && input.studySubjects.length > 0 
    ? input.studySubjects 
    : [
        { subject: '수학', textbook: '기본 교재', purpose: '기초 실력 향상' },
        { subject: '영어', textbook: '기본 교재', purpose: '어휘력 증진' },
        { subject: '국어', textbook: '기본 교재', purpose: '독해력 향상' }
      ];
  
  // 학습 기간의 주차별 계획 생성
  const totalDays = Math.ceil((studyEndDate.getTime() - studyStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const weekCount = Math.ceil(totalDays / 7);
  
  for (let week = 1; week <= weekCount; week++) {
    // 주차별 날짜 계산 - 학습 기간 기준
    const weekStartDate = new Date(studyStartDate);
    weekStartDate.setDate(studyStartDate.getDate() + (week - 1) * 7);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekStartDate.getDate() + 6);
    
    // 학습 기간을 벗어나지 않도록 조정
    if (weekEndDate > studyEndDate) {
      weekEndDate.setTime(studyEndDate.getTime());
    }
    
    plans.push({
      id: `week-${Date.now()}-${Math.random()}`,
      weekLabel: `${week}주차`,
      startDate: weekStartDate.toISOString().split('T')[0],
      endDate: weekEndDate.toISOString().split('T')[0],
      monday: subjects[0] ? `${subjects[0].subject} 학습` : "기본 학습",
      tuesday: subjects[1] ? `${subjects[1].subject} 학습` : "복습",
      wednesday: subjects[0] ? `${subjects[0].subject} 심화 학습` : "문제 풀이",
      thursday: subjects[2] ? `${subjects[2].subject} 학습` : "자기주도 학습",
      friday: `주간 복습 및 ${subjects[0]?.subject || '기본'} 정리`,
      saturday: "프로젝트 학습 및 실습",
      sunday: "휴식 및 다음 주 준비"
    });
  }
  
  return plans;
}

/**
 * AI 생성 실패 시 기본 월간 계획 생성
 */
function generateFallbackMonthlyPlan(input: MonthlyPlanInput): GeneratedMonthlyPlan {
  // 항상 오늘부터 한 달 계산
  const today = new Date();
  const oneMonthLater = new Date(today);
  oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);
  
  return {
    events: generateSampleEvents(today, oneMonthLater, input),
    weeklyPlans: generateWeeklyPlans(today, oneMonthLater, input)
  };
}