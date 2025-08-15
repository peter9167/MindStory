/**
 * 월간 계획 관련 타입 정의
 */

// 학습 태도 타입
export interface LearningAttitude {
  preview: { checked: boolean; startTime: string; endTime: string }; // 예습
  note: { checked: boolean; startTime: string; endTime: string }; // 필기
  review: { checked: boolean; startTime: string; endTime: string }; // 복습
  understand: { checked: boolean; startTime: string; endTime: string }; // 이해
  remember: { checked: boolean; startTime: string; endTime: string }; // 기억
  media: { checked: boolean; startTime: string; endTime: string }; // 미디어
}

// 과목별 학습 내용
export interface SubjectContent {
  id: string;
  subject: string; // 과목명
  content: string; // 학습 내용
}

// 일일 학습 계획 데이터
export interface DailyStudyPlan {
  attitude: LearningAttitude;
  subjects: SubjectContent[];
  meta: string; // Meta 정보
}

// 월간 계획 이벤트 타입
export interface MonthlyPlanEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD 형식
  description?: string;
  backgroundColor?: string;
  borderColor?: string;
  dailyPlan?: DailyStudyPlan; // 일일 학습 계획 데이터
  extendedProps?: {
    dailyPlan?: DailyStudyPlan;
    isWeeklyPlan?: boolean;
    planGroup?: string;
    weekIndex?: number;
    totalWeeks?: number;
    startDate?: string;
    endDate?: string;
    originalTitle?: string;
    originalDescription?: string;
    completed?: boolean;
    [key: string]: any;
  };
}

// 주간 계획 행 타입
export interface WeeklyPlanRow {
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
  // 점검 관련 필드
  mondayCompleted?: boolean;
  tuesdayCompleted?: boolean;
  wednesdayCompleted?: boolean;
  thursdayCompleted?: boolean;
  fridayCompleted?: boolean;
  saturdayCompleted?: boolean;
  sundayCompleted?: boolean;
}

// 월간 계획 전체 데이터 타입
export interface MonthlyPlanningData {
  events: MonthlyPlanEvent[];
  weeklyPlans: WeeklyPlanRow[];
}

// 컴포넌트 Props 타입
export interface MonthlyPlanningProps {
  onDataChange?: (data: any) => void;
  sessionData?: {
    studySubjects?: any[];
    strategicSubjects?: any[];
    learningRoadmap?: any;
  };
}