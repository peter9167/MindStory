// 활동 카테고리 인터페이스
export interface ActivityCategory {
  id: string;
  label: string;
  activities: string[];
}

// 기본 카테고리 정의
export const DEFAULT_CATEGORIES: ActivityCategory[] = [
  { id: 'other', label: '기타', activities: ['직접입력'] },  // 기타를 맨 위로, 직접입력 포함
  { id: 'basic', label: '기본', activities: ['수면', '아침 식사', '점심 식사', '저녁 식사', '준비', '이동', '학교'] },
  { id: 'study', label: '학습', activities: ['학원', '과외', '마인드스토리', '숙제', '공부'] },
  { id: 'leisure', label: '여가활동', activities: ['휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'] }
];
