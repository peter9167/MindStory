export type AbilityKey =
  | 'vocabulary'
  | 'comprehension'
  | 'perceptualRepresentation'
  | 'numeracy'
  | 'spatialPerception'
  | 'spatialReasoning'
  | 'academicAttitude';

export type LearningStyleKey =
  | '협동형'
  | '순차형'
  | '직관형'
  | '감성형'
  | '잠재형'
  | '통합형';

export interface CognitiveQuestion {
  id: number;
  cycle: number;
  ability: AbilityKey;
  text: string;
  options: [string, string, string, string];
  reverse?: boolean; // 역채점 문항
}

export const cognitiveQuestions: CognitiveQuestion[] = [
  // 사이클 1: 학습장면
  { id: 1, cycle: 1, ability: 'vocabulary', text: '처음 듣는 단어가 나오면 나는…', options: ['무슨 뜻인지 전혀 모르겠다', '느낌만 약하게 짐작한다', '문맥을 보면 대략 알겠다', '문맥 속에서 의미가 정확히 떠오른다'] },
  { id: 2, cycle: 1, ability: 'comprehension', text: '선생님 설명을 들을 때 나는…', options: ['여러 번 들어도 잘 모르겠다', '단어 중심으로만 이해하려 한다', '설명이 있으면 어느 정도 이해된다', '원인·관계까지 자연스럽게 보인다'] },
  { id: 3, cycle: 1, ability: 'perceptualRepresentation', text: '새로운 내용을 배울 때 나는…', options: ['장면이 잘 떠오르지 않는다', '단편적 그림만 떠오른다', '대략적인 모습은 떠오른다', '구조나 관계가 그림처럼 명확히 떠오른다'] },
  { id: 4, cycle: 1, ability: 'numeracy', text: '수학·과학 시간에 \'규칙 찾기\'나 \'패턴 문제\'를 볼 때 나는…', options: ['규칙이 보이지 않아 어디서 시작해야 할지 모르겠다', '여러 번 시도해야 겨우 규칙을 찾는다', '문제를 풀다 보면 규칙이 조금씩 보인다', '숫자·식·도형의 규칙성이 빠르게 파악된다'] },
  { id: 5, cycle: 1, ability: 'spatialPerception', text: '칠판이나 화면에 나온 그림·도표·지도 설명을 들을 때 나는…', options: ['방향·구조가 잘 이해되지 않는다', '설명을 여러 번 들어야 한다', '천천히 보면 이해된다', '전체 구조와 위치 관계가 비교적 빨리 잡힌다'] },
  { id: 6, cycle: 1, ability: 'spatialReasoning', text: '여러 힌트나 단서를 보면 나는…', options: ['서로 어떤 관계인지 전혀 모르겠다', '단서를 봐도 연결이 잘 안 된다', '하나씩 보면 어느 정도 이어지는 것 같다', '전체가 자연스럽게 연결되어 보인다'] },
  { id: 7, cycle: 1, ability: 'academicAttitude', text: '수업 시간에 새 과제를 주면 나는…', options: ['바로 시작한다', '조금 망설이다가 시작한다', '무엇부터 해야 할지 몰라 머뭇거린다', '부담되어 미루거나 포기하고 싶을 때가 많다'], reverse: true },

  // 사이클 2: 생활 루틴·정리·시간 사용
  { id: 8, cycle: 2, ability: 'vocabulary', text: '비슷한 단어를 보면 나는…', options: ['거의 차이를 모르겠다', '헷갈리는 경우가 많다', '의미 차이를 어느 정도 느낀다', '뉘앙스 차이가 명확히 느껴진다'] },
  { id: 9, cycle: 2, ability: 'comprehension', text: '부모님이나 교사가 "돌려서 말할" 때, 나는…', options: ['말 그대로만 이해한다', '기분이 이상하지만 이유는 잘 모르는 편이다', '나중에야 뜻을 알게 된다', '말 속에 담긴 의도나 부탁 등 숨은 의미를 꽤 잘 알아챈다'] },
  { id: 10, cycle: 2, ability: 'perceptualRepresentation', text: '하루 계획이나 해야 할 일을 정리할 때 나는…', options: ['무엇부터 적어야 할지 몰라서 시작이 어렵다', '생각나는 대로 적다 보니 금방 헷갈린다', '일단 적을 수는 있지만 정리가 잘 되지 않는다', '해야 할 일들을 표나 그림으로 표시하면 훨씬 더 정리가 잘 된다'] },
  { id: 11, cycle: 2, ability: 'numeracy', text: '하루 할 일을 정리할 때 나는…', options: ['그냥 그때그때 생각나는 대로 한다', '대략 머릿속으로만 생각한다', '해야 할 일을 목록으로 적어두려 한다', '우선순위와 순서를 정해 구체적으로 계획한다'] },
  { id: 12, cycle: 2, ability: 'spatialPerception', text: '집·학교·학원 등 자주 가는 곳의 위치 관계를 나는…', options: ['자주 헷갈린다', '두세번 가면 외워진다', '대체로 알고 있다', '머릿속 지도처럼 꽤 잘 떠올릴 수 있다'] },
  { id: 13, cycle: 2, ability: 'spatialReasoning', text: '현재의 상황을 보면 앞으로 어떻게 될지 나는…', options: ['거의 예측하지 못한다', '막연하게만 느껴진다', '어느 정도는 떠오른다', '흐름이 명확하게 보인다'] },
  { id: 14, cycle: 2, ability: 'academicAttitude', text: '준비물·약속·일정을 챙길 때 나는…', options: ['거의 잊지 않는다', '가끔 잊어버린다', '자주 빠뜨린다', '누군가의 도움 없이는 잘 챙기지 못하는 편이다'], reverse: true },

  // 사이클 3: 정서·감정·스트레스 상황
  { id: 15, cycle: 3, ability: 'vocabulary', text: '말하고 싶은 내용을 떠올릴 때 나는…', options: ['표현이 잘 떠오르지 않는다', '단순한 표현만 생각난다', '어느 정도 표현이 정리된다', '정확한 단어와 표현이 자연스럽게 떠오른다'] },
  { id: 16, cycle: 3, ability: 'comprehension', text: '새로운 내용을 들었을 때 나는…', options: ['이해가 잘 안 된다', '헷갈려서 피하게 된다', '비슷한 내용이 떠오르긴 한다', '관련된 예시나 개념이 자동으로 떠오른다'] },
  { id: 17, cycle: 3, ability: 'perceptualRepresentation', text: '힘든 일이 있었던 하루를 떠올릴 때 나는…', options: ['그냥 좋았다/싫었다 정도만 생각난다', '장면이 뒤죽박죽 떠오른다', '대략 순서를 떠올린다', '하루의 사건·감정을 머릿속에서 장면·흐름으로 정리해보곤 한다'] },
  { id: 18, cycle: 3, ability: 'numeracy', text: '복잡한 문제나 과제가 생겼을 때 나는…', options: ['느낌대로 해결하려 한다', '한 번에 해결하려다 막힌다', '어디부터 해야 할지 고민만 한다', '문제를 단계별로 나누어 순서대로 해결하려 한다'] },
  { id: 19, cycle: 3, ability: 'spatialPerception', text: '사람들 표정·분위기 변화를 느끼는 편은…', options: ['잘 못 느낀다', '느리게 느낀다', '대체로 알아차리는 편이다', '눈빛·표정·몸짓 등으로 분위기를 빠르게 감지한다'] },
  { id: 20, cycle: 3, ability: 'spatialReasoning', text: '복잡한 문제를 보면 나는…', options: ['어디서부터 시작해야 할지 모르겠다', '여러 번 시도해야 감이 온다', '하다 보면 방향이 잡힌다', '전체 구조와 해결 방향이 바로 떠오른다'] },
  { id: 21, cycle: 3, ability: 'academicAttitude', text: '작은 실수나 지적을 들으면 나는…', options: ['금방 잊는다', '조금 기분 나쁘지만 곧 회복된다', '한동안 계속 신경 쓰인다', '불안·긴장으로 다음 행동이 더 어려워진다'], reverse: true },

  // 사이클 4: 대인관계·소통·협력 상황
  { id: 22, cycle: 4, ability: 'vocabulary', text: '대화 중에 상대가 쓴 단어나 표현이 낯설면 나는…', options: ['그냥 넘겨 듣는다', '대충 의미를 짐작한다', '나중에 찾아본다', '바로 질문하거나 의미를 확인하려 한다'] },
  { id: 23, cycle: 4, ability: 'comprehension', text: '문장을 읽을 때 나는…', options: ['단어만 따로따로 보인다', '전체 흐름을 잡기 어렵다', '문맥을 보면 어느 정도 이해된다', '글의 구조·의도·관계가 한 번에 보인다'] },
  { id: 24, cycle: 4, ability: 'perceptualRepresentation', text: '여러 사람의 입장을 들었을 때 나는…', options: ['누가 무슨 말을 했는지 헷갈린다', '그때그때만 듣고 잊는다', '대략 기억은 한다', '입장·관계·갈등 구조를 머릿속에서 정리해본다'] },
  { id: 25, cycle: 4, ability: 'numeracy', text: '여러 일을 처리할 때 나는…', options: ['동시에 하려고 한다', '하다 보면 섞인다', '일처리의 속도가 느린 편이다', '하나씩 순서대로 처리하는 것이 가장 편하다'] },
  { id: 26, cycle: 4, ability: 'spatialPerception', text: '여러 일을 해야 할 때 나는…', options: ['한 가지씩만 해야 마음이 편하다', '동시에 하면 헷갈린다', '일처리의 속도가 빠른 편이다', '여러 일을 동시에 처리하는 것이 더 자연스럽다'] },
  { id: 27, cycle: 4, ability: 'spatialReasoning', text: '친구들과 놀이나 게임을 할 때 나는…', options: ['규칙이 잘 보이지 않는다', '여러 번 읽어야 조금 보인다', '천천히 보면 규칙을 찾을 수 있다', '패턴이 빠르게 파악된다'] },
  { id: 28, cycle: 4, ability: 'academicAttitude', text: '새로운 모둠이나 집단에 들어갈 때 나는…', options: ['금방 적응한다', '조금 어색하지만 곧 익숙해진다', '긴장되어 말을 줄인다', '실수·평가가 두려워 참여를 피하고 싶어진다'], reverse: true },

  // 사이클 5: 과제·시험·실행 기능
  { id: 29, cycle: 5, ability: 'vocabulary', text: '누군가 애매하게 말할 때 나는…', options: ['무슨 뜻인지 잘 모르겠다', '느낌만 답답하다', '고민하면 조금은 알겠다', '표현의 불명확함이나 숨은 의미가 바로 느껴진다'] },
  { id: 30, cycle: 5, ability: 'comprehension', text: '문제를 읽고 "이 문제는 무엇을 묻는가"를 파악하는 속도는…', options: ['매우 느리다', '조금 느리다', '보통이다', '비교적 빠른 편이다'] },
  { id: 31, cycle: 5, ability: 'perceptualRepresentation', text: '시험 공부를 할 때 나는…', options: ['그냥 책을 여러 번 읽는다', '밑줄·형광펜만 사용한다', '간단히 요약만 한다', '단원 구조·개념 관계를 도식·표·마인드맵으로 정리해본다'] },
  { id: 32, cycle: 5, ability: 'numeracy', text: '여러 과제·시험 일정이 겹칠 때 나는…', options: ['아무것도 손대지 못한다', '눈앞의 것부터 한다', '어느 정도 순서를 정한다', '마감·중요도·소요시간을 고려해 순서를 다시 정한다'] },
  { id: 33, cycle: 5, ability: 'spatialPerception', text: '시험장·교실이 바뀌었을 때 나는…', options: ['매우 불편하고 정신이 없다', '한참 지나야 적응된다', '약간 어색하지만 괜찮다', '자리·출입구·감독 위치 등을 빠르게 파악해 안정된다'] },
  { id: 34, cycle: 5, ability: 'spatialReasoning', text: '새로운 상황을 만나면 나는…', options: ['예상이 거의 안 된다', '상황을 파악하는 데 시간이 걸린다', '어느 정도 흐름은 보인다', '앞으로의 전개가 비교적 정확히 떠오른다'] },
  { id: 35, cycle: 5, ability: 'academicAttitude', text: '해야 할 공부가 많을 때 나는…', options: ['해야겠다고만 생각한다', '조금 하다가 멈춘다', '마감이 다가오면 몰아서 한다', '부담감 때문에 자주 미루거나 회피하게 된다'], reverse: true },

  // 사이클 6: 진로·미래·자기 이해
  { id: 36, cycle: 6, ability: 'vocabulary', text: '긴 글을 읽을 때 나는…', options: ['단어 뜻이 자주 막힌다', '읽다가 이해가 끊긴다', '문맥을 보면 대충 알겠다', '중요한 단어·표현을 빠르게 파악해 내용이 잘 이해된다'] },
  { id: 37, cycle: 6, ability: 'comprehension', text: '설명 속 숨은 뜻(의도·원인·관계)을 이해할 때 나는…', options: ['글자 그대로 받아들인다', '나중에야 이해된다', '대체로 맞게 파악한다', '말 속에 숨은 의미·관계를 바로 읽어낸다'] },
  { id: 38, cycle: 6, ability: 'perceptualRepresentation', text: '새로운 내용을 배울 때 나는…', options: ['글만 보면 잘 이해되지 않는다', '그림이 있어도 정리가 어렵다', '그림·표가 있으면 조금 도움이 된다', '내용을 머릿속에서 \'그림·구조\'로 바꿔 이해하는 편이다'] },
  { id: 39, cycle: 6, ability: 'numeracy', text: '여러 가지 숫자 문제나 규칙 찾기 문제를 볼 때 나는…', options: ['숫자 문제를 보면 바로 어렵다고 느낀다', '규칙을 찾아보려고 하지만 잘 모르겠다', '조금 생각하면 규칙이 보일 때가 있다', '규칙을 찾거나 숫자 문제를 풀 때 재미있고 잘 된다'] },
  { id: 40, cycle: 6, ability: 'spatialPerception', text: '처음 보는 지도·사진·공간 자료를 볼 때 나는…', options: ['무엇을 보는지 잘 모르겠다', '이해하는 데 오래 걸린다', '설명이 있으면 이해된다', '위치·방향·모양을 빠르게 파악해 이해가 잘 된다'] },
  { id: 41, cycle: 6, ability: 'spatialReasoning', text: '이유나 규칙을 찾아야 할 때 나는…', options: ['힌트가 많으면 무엇이 중요한지 모르겠다', '힌트들을 봐도 서로 어떻게 이어지는지 잘 모르겠다', '힌트를 하나씩 살펴보면 규칙을 어느 정도 찾을 수 있다', '힌트들이 왜 그런지, 어떤 순서인지 머릿속에서 잘 이어진다'] },
  { id: 42, cycle: 6, ability: 'academicAttitude', text: '어려운 과제가 있을 때 나는…', options: ['바로 해결하려 한다', '시간을 두고 천천히 한다', '부담되어 쉽게 미룬다', '어떻게 해야 할지 몰라 시작조차 어려울 때가 많다'], reverse: true }
];

// 사이클 정보
export const cycleInfo = {
  1: { name: '학습장면', icon: '📚', color: '#6366f1' },
  2: { name: '생활 루틴', icon: '🏠', color: '#8b5cf6' },
  3: { name: '정서·감정', icon: '💭', color: '#a855f7' },
  4: { name: '대인관계', icon: '👥', color: '#d946ef' },
  5: { name: '과제·시험', icon: '📝', color: '#ec4899' },
  6: { name: '진로·미래', icon: '🎯', color: '#f43f5e' },
} as const;

// 인지능력 정보
export const abilityInfo: Record<AbilityKey, { color: string; icon: string; description: string; name: string }> = {
  vocabulary: { color: '#ef4444', icon: '📖', description: '단어의 의미와 뉘앙스를 파악하는 능력', name: '어휘력' },
  comprehension: { color: '#f97316', icon: '💡', description: '문맥과 숨은 의미를 파악하는 능력', name: '이해력' },
  perceptualRepresentation: { color: '#eab308', icon: '🎨', description: '정보를 시각적 구조로 변환하는 능력', name: '지각표상' },
  numeracy: { color: '#22c55e', icon: '🔢', description: '규칙과 패턴을 찾고 순서화하는 능력', name: '수리력' },
  spatialPerception: { color: '#14b8a6', icon: '🗺️', description: '공간과 위치 관계를 파악하는 능력', name: '공간지각' },
  spatialReasoning: { color: '#3b82f6', icon: '🧩', description: '단서를 연결해 전체를 추론하는 능력', name: '공간추리' },
  academicAttitude: { color: '#8b5cf6', icon: '⚡', description: '과제 시작과 실행을 조절하는 능력', name: '학업태도' },
};

// 학습유형 정보
export const learningStyles: Record<LearningStyleKey, {
  color: string;
  icon: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  strategies: string[];
}> = {
  협동형: {
    color: '#22c55e',
    icon: '🤝',
    title: '협동형 (Cooperative)',
    subtitle: '함께할 때 빛나는 소통형 학습자',
    description: '말·표정·상황의 분위기와 뉘앙스를 잘 읽으며, 토론과 협력 활동에서 실력이 빠르게 상승합니다.',
    features: ['언어적 이해력과 사회적 지각능력이 강점', '설명을 듣거나 다른 사람과 함께 학습할 때 이해가 깊어짐', '친구·선생님의 말 속 의미를 잘 파악'],
    strategies: ['배운 내용을 말로 요약하기', '친구에게 설명해보기', '토론·모둠활동 적극 참여']
  },
  순차형: {
    color: '#3b82f6',
    icon: '📋',
    title: '순차형 (Sequential)',
    subtitle: '차근차근 정리하는 계획형 학습자',
    description: '하나씩, 차근차근 단계대로 처리할 때 안정감을 느끼며, 절차와 규칙을 좋아합니다.',
    features: ['정리·계획·우선순위·체크리스트 방식이 잘 맞음', '실수를 줄이는 데 강점', '한 가지씩 해결하는 것이 효율적'],
    strategies: ['할 일을 잘게 나누기', '번호·순서 매기기', '계획표·루틴 만들기']
  },
  직관형: {
    color: '#8b5cf6',
    icon: '⚡',
    title: '직관형 (Intuitive)',
    subtitle: '패턴을 꿰뚫는 통찰형 학습자',
    description: '규칙, 흐름, 패턴을 빠르게 파악하고 전체를 먼저 보고 구조나 관계를 한 번에 이해합니다.',
    features: ['비교·분석·추론, 도식화, 구조화된 학습에서 강점', '"왜 그런지"를 이해하는 속도가 빠름', '그림·표·마인드맵 활용이 효과적'],
    strategies: ['개념 구조도 직접 그려보기', '규칙 찾기, 비교·분류 학습', '원리 이해 → 문제 적용']
  },
  감성형: {
    color: '#ec4899',
    icon: '💖',
    title: '감성형 (Emotional)',
    subtitle: '감정과 함께 기억하는 공감형 학습자',
    description: '감정과 분위기를 깊이 느끼고, 장면·감정·경험이 결합된 형태로 기억하는 경향이 있습니다.',
    features: ['안정된 환경에서 집중과 이해도가 높아짐', '학습 동기가 감정 상태에 크게 영향', '칭찬·지지·공감이 강력한 동기'],
    strategies: ['감정 정리: 글·그림·대화로 표현', '과정 중심 피드백 받기', '작은 성공 경험 쌓기']
  },
  잠재형: {
    color: '#f59e0b',
    icon: '🌱',
    title: '잠재형 (Latent)',
    subtitle: '시작이 어려운 잠재력형 학습자',
    description: '능력이 부족한 것이 아니라, 실행 기능·시작 행동·정서적 부담 때문에 학습이 활성화되지 않는 패턴입니다.',
    features: ['해야 할 일을 알지만 시작이 잘 안 됨', '과제의 양이나 난이도가 커지면 실행이 멈춤', '외부 구조(지도·일정)가 큰 도움'],
    strategies: ['작게 나누기 → 첫 단계 시작하기', '타이머 5분 시작법', '체크리스트와 미션 활용']
  },
  통합형: {
    color: '#6366f1',
    icon: '🌟',
    title: '통합형 (Integrated)',
    subtitle: '균형 잡힌 만능형 학습자',
    description: '특정 능력이 두드러지지 않고 여러 영역이 균형 잡힌 유형으로, 다양한 학습방식이 모두 가능합니다.',
    features: ['상황과 과목에 따라 유연하게 적응', '새로운 교수법·활동에도 잘 적응', '전반적으로 안정된 인지 구조'],
    strategies: ['다양한 학습전략 경험하기', '본인에게 가장 맞는 방식 탐색', '전략 선택 능력 기르기']
  }
};

// 학습유형별 해당 문항 (점수 계산용)
export const styleQuestions: Record<LearningStyleKey, number[]> = {
  협동형: [9, 19, 22, 23, 24],
  순차형: [11, 18, 25, 32, 41],
  감성형: [9, 16, 17, 19, 21, 28, 29, 37],
  직관형: [1, 3, 4, 5, 6, 8, 12, 13, 20, 27, 30, 34, 38, 39, 40, 41],
  잠재형: [7, 14, 21, 28, 35, 42],
  통합형: [2, 3, 5, 6, 10, 17, 20, 23, 24, 31, 34, 38]
};
