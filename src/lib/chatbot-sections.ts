// 챗봇 섹션별 AI 학습 가이드 데이터

export type SectionKey =
  | 'timeManagement'
  | 'projectPlanning'
  | 'fixedSchedule'
  | 'selfObservation'
  | 'strategicSubjects'
  | 'learningRoadmap'
  | 'monthlyPlanning';

export interface TableSchema {
  name: string;         // 테이블명 (예: "학교 시간표")
  columns: string[];    // 컬럼명 목록
  description?: string; // 간단한 설명 (선택)
}

export interface SectionGuide {
  title: string;
  objectives: string[];
  method: string;
  requiredFields: string[];
  tables: TableSchema[];
}

export const SECTION_GUIDES: Record<SectionKey, SectionGuide> = {
  timeManagement: {
    title: '개인 학습자의 공부 현황',
    objectives: [
      '과목별 공부 현황을 작성하고 학습 계획을 조정하고 변경하여 학습의 유연성을 기를 수 있다.',
      '집중해야 할 과목을 명확하게 파악하고 공부 시간을 분배하여, 각 과목을 균형 있게 다룬다.',
    ],
    method:
      '1. 과목별 학습 교재를 기록하고 교재를 사용하는 목적을 기록한다.\n2. 모든 교재에서의 우선순위와 주간 평균 할애 시간을 기록한다.',
    requiredFields: ['과목, 교재명(출판사), 목적'],
    tables: [
      {
        name: '학교 시간표',
        columns: ['교시', '월요일', '화요일', '수요일', '목요일', '금요일'],
        description: '학교 정규 수업 시간표',
      },
      {
        name: '과목별 학습 현황',
        columns: ['과목*', '교재명*', '출판사', '목적*', '우선순위*', '주간 평균시간*', '역할 수행*', '학습기간*'],
        description: '개인 학습 과목 및 교재 정보 (*는 필수)',
      },
    ],
  },

  projectPlanning: {
    title: '프로젝트 계획 수립',
    objectives: [
      '정해진 기간 계획을 세워, 달성 목표를 구체화할 수 있다.',
      '계획별 전략을 수립할 수 있다.',
    ],
    method:
      '1. 프로젝트와 그에 따른 목표를 기록하고\n2. 프로젝트 달성을 위한 개별 전략을 수립한다\n3. 공부 외의 계획을 함께 기록하여 프로젝트 수행 기간의 집중도를 확인할 수 있다.',
    requiredFields: ['프로젝트명, 이번 계획의 전략, 프로젝트 목표, 과목별 학습 계획'],
    tables: [
      {
        name: '프로젝트 정보',
        columns: ['프로젝트명*', '전략'],
      },
      {
        name: '프로젝트 목표',
        columns: ['목표*'],
      },
      {
        name: '학습 계획',
        columns: ['계획*'],
      },
      {
        name: '기타 계획',
        columns: ['계획'],
      },
    ],
  },

  fixedSchedule: {
    title: '고정 시간 관리',
    objectives: [
      '요일별로 시간을 고정된 활동 시간으로 기록하여 자신의 활동 모습을 파악할 수 있다.',
      '고정 시간 외에 가용 시간을 구분하여 휴식 시간과 공부 시간, 과제 시간 등으로 세분하여 활용할 수 있다.',
    ],
    method:
      '1. 가급적 상세하게 요일별로 활동을 기록한다.\n2. 가용 시간 중에서 공부에 할애하고 싶은 시간을 순공 시간으로 기록한다.\n\n**복사 단축키**: Ctrl/Cmd + 드래그',
    requiredFields: ['고정 활동 시간표'],
    tables: [
      {
        name: '고정 시간 설정',
        columns: ['시작일*', '종료일*', '요일 선택*'],
      },
      {
        name: '시간대별 활동',
        columns: ['시작 시간', '종료 시간', '활동', '메모'],
      },
      {
        name: '순공시간',
        columns: ['요일', '순공시간(분)'],
      },
    ],
  },

  selfObservation: {
    title: '자기 관찰 분석 활동',
    objectives: [
      '자신의 시간 활용 모습을 살펴 활동 내용을 영역별로 구분할 수 있다.',
      '시간을 잘 활용하고 있는지를 판단하고 시간을 적절하게 활용할 수 있다.',
    ],
    method:
      '1. 고정 시간 및 자기 관찰 기록을 토대로 활동 영역별 시간을 주 단위로 기록한다.\n2. 시간 활용의 만족도를 구분하고, 불만족스러운 부분과 저해 요인을 찾고 활용 가능한 방법을 생각해 본다.',
    requiredFields: ['시간대별 활동 기록'],
    tables: [
      {
        name: '자기 관찰 기록',
        columns: ['날짜', '활동', '만족도(1-5)', '저해요인', '전환방법'],
      },
      {
        name: '일간 계획',
        columns: ['날짜', '계획 내용'],
      },
      {
        name: '주간 계획',
        columns: ['주차', '계획 내용'],
      },
      {
        name: '월간 계획',
        columns: ['월', '계획 내용'],
      },
    ],
  },

  strategicSubjects: {
    title: '전략과목 선정',
    objectives: [
      '치중해야 할 과목에 대한 우선순위를 결정할 수 있다.',
      '과목별 목표와 활용 자료를 정리하여 도움받을 수 있는 자원을 찾을 수 있다.',
    ],
    method:
      '1. 이번 시험에 가장 치중해야 할 과목을 전략 과목으로 정하고 목표와 구체적 방법을 모색한다.\n2. 평소 가장 취약한 과목과 스스로 주요 과목이라고 생각하는 과목을 정리해 본다.\n3. 예상 시험 범위와 활용 자료 및 전략을 수립한다.',
    requiredFields: ['주요 과목, 기타 과목의 학습 시간 및 방법'],
    tables: [
      {
        name: '학습자 정보',
        columns: ['학교급*', '학년*', '시험 유형*'],
      },
      {
        name: '전략과목',
        columns: ['과목명*', '목표점수', '현재점수'],
      },
      {
        name: '시험범위',
        columns: ['과목', '시험범위'],
      },
    ],
  },

  learningRoadmap: {
    title: '학습 로드맵',
    objectives: [
      '특정 기간 활용 가능한 공부 시간을 파악할 수 있다.',
      '특정 기간 동안 학습할 분량의 과제와 목표를 정한다.',
    ],
    method:
      '1. 고정 시간 조사 자료를 통해 공부 가능 시간을 조사한다.\n2. 과목별 교재에서 학습해야 할 학습량을 소단원(중단원) 중심으로 기록한다.\n3. 할당 시간과 하루 목표를 정한 후 학습 날짜를 정한다.',
    requiredFields: ['AI 로드맵 생성 버튼 클릭'],
    tables: [
      {
        name: '학습 목표',
        columns: ['목표 순위', '목표 점수'],
      },
      {
        name: '일별 과목 학습',
        columns: ['날짜', '과목', '학습내용', '학습시간'],
      },
    ],
  },

  monthlyPlanning: {
    title: '월간 계획 수립',
    objectives: [
      '월간 필요 학습 내용을 요일별로 분산 배치한다.',
      '학습 기간 동안 고려해야 할 사항을 알 수 있다.',
    ],
    method:
      '1. 학습 로드맵을 참고로 필요 학습 분량을 날짜와 요일에 맞추어 분산 배치한다.\n2. 학습 주간에 발생할 일이나 점검해야 할 사항은 기록한다.',
    requiredFields: ['월간 목표, 주간 계획, 일일 계획'],
    tables: [
      {
        name: '월간 계획',
        columns: ['날짜', '과목별 학습 내용', '메타인지 점수'],
      },
    ],
  },
};

/**
 * 섹션의 초기 챗봇 메시지 생성
 */
export function generateInitialMessage(sectionKey: SectionKey | null): string {
  if (!sectionKey) {
    return '안녕하세요! 저는 AI Teacher입니다. 📚\n\n시간관리 프로그램을 시작하려면 **섹션을 선택**해주세요.\n\n각 섹션에 들어가시면 해당 활동에 대한 목표와 방법을 안내해드리고, 궁금한 점이 있으시면 언제든 질문해주세요! 💡';
  }

  const guide = SECTION_GUIDES[sectionKey];

  return `# ${guide.title}

안녕하세요! 저는 AI Teacher입니다. 📚

**활동 목표** 🎯
${guide.objectives.map((obj, index) => `${index + 1}. ${obj}`).join('\n')}

**활동 방법** 📝

${guide.method}`;
}

/**
 * 섹션명을 한글로 변환
 */
export function getSectionTitle(sectionKey: SectionKey | null): string {
  if (!sectionKey) return '시간관리';
  return SECTION_GUIDES[sectionKey].title;
}
