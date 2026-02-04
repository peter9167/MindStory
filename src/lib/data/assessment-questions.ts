export type CategoryKey =
  | 'timeAwareness'
  | 'timeAllocation'
  | 'gapTime'
  | 'planDesign'
  | 'selfCheck'
  | 'executionControl';

export interface AssessmentQuestion {
  id: number;
  category: CategoryKey;
  question: string;
}

export const assessmentQuestions: AssessmentQuestion[] = [
  { id: 1, category: 'timeAwareness', question: '나는 하루에 공부하는 시간의 양을 대략적으로 알고 있다.' },
  { id: 2, category: 'timeAllocation', question: '나는 공부할 시간과 쉬는 시간을 구분해서 사용한다.' },
  { id: 3, category: 'gapTime', question: '나는 수업이 끝난 뒤 남은 짧은 시간에 배운 내용을 정리한다.' },
  { id: 4, category: 'planDesign', question: '나는 어떤 과목에 더 많은 시간을 써야 하는지 알고 있다.' },
  { id: 5, category: 'selfCheck', question: '나는 하루 중 여유 시간을 고려하여 학습 일정을 짠다.' },
  { id: 6, category: 'executionControl', question: '나는 이동 중이나 대기시간에 공부할 내용을 떠올린다.' },
  { id: 7, category: 'timeAwareness', question: '나는 공부가 잘 안 되는 이유를 스스로 점검해 본다.' },
  { id: 8, category: 'timeAllocation', question: '나는 계획 세우는 시간을 따로 확보한다.' },
  { id: 9, category: 'gapTime', question: '나는 짧은 시간에도 해야 할 일을 확인하고 처리한다.' },
  { id: 10, category: 'planDesign', question: '나는 수업시간을 효율적으로 활용하려고 노력한다.' },
  { id: 11, category: 'selfCheck', question: '나는 하루 중 낭비되는 시간이 어느 정도인지 알고 있다.' },
  { id: 12, category: 'executionControl', question: '나는 스마트폰을 사용하기 전 자투리시간을 먼저 활용한다.' },
  { id: 13, category: 'timeAwareness', question: '나는 공부 시간 대비 성과가 나지 않는 이유를 생각해 본다.' },
  { id: 14, category: 'timeAllocation', question: '나는 하루를 마치며 남은 시간을 돌아본다.' },
  { id: 15, category: 'gapTime', question: '나는 하루를 마치며 남은 시간에 내일 계획을 점검한다.' },
  { id: 16, category: 'planDesign', question: '나는 공부하기 전, 사용할 수 있는 시간을 먼저 계산한다.' },
  { id: 17, category: 'selfCheck', question: '나는 매일 공부한 내용을 간단히 기록한다.' },
  { id: 18, category: 'executionControl', question: '나는 주간 또는 월간 학습계획표를 작성한다.' },
  { id: 19, category: 'timeAwareness', question: '나는 과목별 범위를 고려해 학습계획을 세운다.' },
  { id: 20, category: 'timeAllocation', question: '나는 어떤 시간대에 집중이 잘 되는지 알고 있다.' },
  { id: 21, category: 'gapTime', question: '나는 계획한 공부를 끝까지 지키려고 노력한다.' },
  { id: 22, category: 'planDesign', question: '나는 목표를 세우면 스스로 보상을 계획한다.' },
  { id: 23, category: 'selfCheck', question: '나는 계획을 세우기보다 실천 후 결과를 점검한다.' },
  { id: 24, category: 'executionControl', question: '나는 계획이 잘 지켜지지 않으면 원인을 찾아 수정한다.' },
  { id: 25, category: 'timeAwareness', question: '나는 가족이나 학교 일정에 따라 공부 계획을 조정한다.' },
  { id: 26, category: 'timeAllocation', question: '나는 나의 공부 시간과 여가 시간을 비교해본다.' },
  { id: 27, category: 'gapTime', question: '나는 계획 없이 공부하면 불안하거나 집중이 잘 안 된다.' },
  { id: 28, category: 'planDesign', question: '나는 하루 계획보다 먼저 구체적인 학습 로드맵을 세운다.' },
  { id: 29, category: 'selfCheck', question: '나는 일정한 시간에 잠자리에 들고 일어난다.' },
  { id: 30, category: 'executionControl', question: '시간 중심이 아닌 공부 내용 중심으로 플래너를 설계한다.' },
];

export interface CategoryInfo {
  name: string;
  icon: string;
  color: string;
  description: string;
  high: string;
  medium: string;
  low: string;
}

export const categoryInfo: Record<CategoryKey, CategoryInfo> = {
  timeAwareness: {
    name: '시간인식',
    icon: '⏰',
    color: '#FF6B6B',
    description: '자신의 하루와 일주일의 시간 흐름을 파악하는 메타인지 능력',
    high: '하루의 시간 흐름을 정확히 파악하고, 공부가 잘 된 이유와 잘 되지 않은 이유를 스스로 설명할 수 있습니다.',
    medium: '하루의 큰 흐름은 이해하지만, 세부적 시간 분석이 부족해 실천 계획이 정확하지 않습니다.',
    low: '하루가 어떻게 흘러갔는지 파악하지 못해 공부가 밀리는 원인을 설명하기 어렵습니다.',
  },
  timeAllocation: {
    name: '시간배분',
    icon: '⚖️',
    color: '#4ECDC4',
    description: '공부, 휴식, 여가 등을 어떻게 나누고 배치하는지 평가하는 능력',
    high: '공부·휴식·여가 시간을 명확히 구분하고, 집중이 잘 되는 시간대를 알아 전략적으로 배치합니다.',
    medium: '어느 정도 시간 구조를 갖추고 있으나 일관성이 부족해 중간중간 계획이 흔들립니다.',
    low: '공부·휴식·여가가 뒤섞여 하루의 구조가 불명확하고, 시간의 구조가 없어 공부가 확보되지 않습니다.',
  },
  gapTime: {
    name: '틈새시간',
    icon: '⚡',
    color: '#45B7D1',
    description: '3~10분 사이의 짧은 시간을 의미 있는 학습으로 전환하는 능력',
    high: '짧은 시간이 생기면 해야 할 일을 빠르게 떠올리고 즉시 행동으로 옮깁니다.',
    medium: '필요할 때는 틈새시간을 사용하지만 지속성이 부족해 꾸준함이 떨어집니다.',
    low: '틈새시간이 대부분 스마트폰·영상 등으로 흘러가며, 총 공부량이 적습니다.',
  },
  planDesign: {
    name: '계획설계',
    icon: '📋',
    color: '#96CEB4',
    description: '목표를 세우고 전략을 선택하며 학습량과 기간을 배분하는 능력',
    high: '학습 로드맵, 월간 계획을 능숙히 활용하고, 과목별 학습량을 분석하여 계획의 현실성을 높입니다.',
    medium: '목표는 있지만 이를 실행 단계로 구체화하는 데 어려움을 겪습니다.',
    low: '계획 세우는 방법 자체를 모르거나, 계획을 과도하게 많이 적어놓고 실천하지 못합니다.',
  },
  selfCheck: {
    name: '자기점검',
    icon: '🔍',
    color: '#DDA0DD',
    description: '오늘 무엇을 했는지, 무엇이 잘 되었는지를 기록·분석·반성하는 활동',
    high: '하루·주간·월간 점검 루틴이 안정적이며 성취 예측 가능성이 높습니다.',
    medium: '기록을 하긴 하지만 깊이·일관성이 부족합니다.',
    low: '기록 부족으로 인해 문제를 파악하지 못하고 같은 실수를 반복합니다.',
  },
  executionControl: {
    name: '실행조절',
    icon: '🎯',
    color: '#F7DC6F',
    description: '계획을 실제 행동으로 유지하고, 변화된 상황에서 계획을 수정하는 능력',
    high: '계획–실행–점검의 순환을 안정적으로 유지하며, 회복 탄력성을 보입니다.',
    medium: '실행은 하지만 유지가 어렵습니다.',
    low: '계획이 쉽게 무너지고 스마트폰·감정·환경 자극에 의해 집중 흐름이 자주 끊깁니다.',
  },
};

export const answerOptions = [
  { value: 1, label: '전혀 아니다', emoji: '😔' },
  { value: 2, label: '아니다', emoji: '😐' },
  { value: 3, label: '그렇다', emoji: '🙂' },
  { value: 4, label: '매우 그렇다', emoji: '😊' },
];
