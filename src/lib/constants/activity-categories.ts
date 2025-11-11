// 활동 카테고리 인터페이스
export interface ActivityCategory {
  id: string;
  label: string;
  activities: string[];
}

// 기본 카테고리 정의 (시간 유형별 분류)
export const DEFAULT_CATEGORIES: ActivityCategory[] = [
  { id: 'other', label: '기타', activities: ['직접 입력'] },
  { id: 'fixed', label: '고정', activities: ['수면', '아침 식사', '점심 식사', '저녁 식사', '이동', '학교', '학원', '과외'] },
  { id: 'netStudy', label: '순공', activities: ['마인드스토리', '공부'] },
  { id: 'available', label: '가용', activities: ['숙제', '준비', '휴식', '인적교류', '취미', 'TV', '스마트폰', '종교', '게임', '운동'] }
];
