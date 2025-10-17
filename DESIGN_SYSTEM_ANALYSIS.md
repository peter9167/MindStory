# 시간 관리 섹션 버튼 분석 및 색상 규칙

## 📋 전체 버튼 인벤토리

### 1. StudyStatusSection.tsx
| 버튼 | 현재 스타일 | 용도 | 권장 스타일 |
|------|-----------|------|-----------|
| 과목 추가 | default | 새 항목 추가 | ✅ default (primary-600) |
| 모두 저장 | default | 데이터 저장 | ⚠️ bg-secondary-600 hover:bg-secondary-700 |

### 2. StudyStatusTable.tsx
| 버튼 | 현재 스타일 | 용도 | 권장 스타일 |
|------|-----------|------|-----------|
| 삭제 (Trash2) | variant="secondary" | 항목 삭제 | ⚠️ variant="destructive" |

### 3. SectionWrapper.tsx
| 버튼 | 현재 스타일 | 용도 | 권장 스타일 |
|------|-----------|------|-----------|
| 편집/보기 토글 | variant="outline" | 모드 전환 | ✅ variant="outline" |
| 완료하기 | bg-green-600 hover:bg-green-700 | 섹션 완료 | ⚠️ bg-secondary-600 hover:bg-secondary-700 |

### 4. ProgressNavigation.tsx
| 버튼 | 현재 스타일 | 용도 | 권장 스타일 |
|------|-----------|------|-----------|
| 섹션 네비게이션 | variant="ghost" + 조건부 bg | 섹션 이동 | ✅ variant="ghost" + 조건부 bg |

### 5. TimeManagementDashboard.tsx
| 버튼 | 현재 스타일 | 용도 | 권장 스타일 |
|------|-----------|------|-----------|
| 새 세션 시작하기 | bg-primary-600 hover:bg-primary-600 | 세션 생성 | ✅ default (primary-600) |
| 삭제 (Trash2) | variant="secondary" | 세션 삭제 | ⚠️ variant="destructive" |
| 계속하기/세션 보기 | bg-primary-600 hover:bg-primary-600 | 세션 진입 | ✅ default (primary-600) |
| 취소 (Dialog) | variant="outline" | Dialog 닫기 | ✅ variant="outline" |
| 세션 생성 (Dialog) | default | 세션 생성 확인 | ⚠️ bg-secondary-600 hover:bg-secondary-700 |

### 6. ValidationModal.tsx
| 버튼 | 현재 스타일 | 용도 | 권장 스타일 |
|------|-----------|------|-----------|
| 확인 | bg-secondary-600 hover:bg-secondary-700 | 모달 닫기 | ✅ bg-secondary-600 hover:bg-secondary-700 |

## 🎨 확정된 색상 규칙

### Primary (민트 그린) - 기본/긍정적 액션
- **용도**: 추가, 생성, 계속하기, 진입 등
- **색상**: `--color-primary-600` (#16a34a)
- **적용**: default variant

### Secondary (레드) - 중요/완료 액션
- **용도**: 저장, 확인, 완료, 제출 등
- **색상**: `--color-secondary-600` (#ae2620)
- **적용**: `bg-secondary-600 hover:bg-secondary-700`

### Destructive (강한 레드) - 파괴적 액션
- **용도**: 삭제
- **색상**: destructive color
- **적용**: variant="destructive"

### Outline (중립) - 취소/닫기
- **용도**: 취소, 닫기, 모드 전환
- **스타일**: border + bg-background
- **적용**: variant="outline"

### Ghost (투명) - 보조 액션
- **용도**: 네비게이션, 서브 액션
- **스타일**: 투명 배경 + hover 효과
- **적용**: variant="ghost"

## 🔧 수정이 필요한 버튼 목록

### High Priority (기능적 일관성)
1. **StudyStatusTable.tsx:260-266** - 삭제 버튼
   - 현재: `variant="secondary"`
   - 수정: `variant="destructive"`

2. **TimeManagementDashboard.tsx:215-221** - 세션 삭제 버튼
   - 현재: `variant="secondary"`
   - 수정: `variant="destructive"`

### Medium Priority (시각적 일관성)
3. **StudyStatusSection.tsx:153-170** - 모두 저장 버튼
   - 현재: default
   - 수정: `className="bg-secondary-600 hover:bg-secondary-700"`

4. **SectionWrapper.tsx:188-204** - 완료하기 버튼
   - 현재: `bg-green-600 hover:bg-green-700`
   - 수정: `bg-secondary-600 hover:bg-secondary-700`

5. **TimeManagementDashboard.tsx:339-345** - 세션 생성 확인 버튼 (Dialog)
   - 현재: default
   - 수정: `className="bg-secondary-600 hover:bg-secondary-700"`

## 📐 모달/Dialog 배경 규칙

### ValidationModal
- **배경**: `bg-[#f0fdf7]` (primary-50)
- **테두리**: `border-[#dcfce9]` (primary-100)
- **확인 버튼**: `bg-secondary-600`

### AlertDialog (일반)
- **배경**: `bg-[#f0fdf7]` (primary-50) - 옵션
- **확인 버튼**: `bg-secondary-600`
- **취소 버튼**: `variant="outline"`

### Dialog (생성/수정)
- **배경**: default (white)
- **확인 버튼**: `bg-secondary-600`
- **취소 버튼**: `variant="outline"`

## 🎯 버튼 사용 패턴

### Pattern 1: 확인/취소 다이얼로그
```tsx
<Button variant="outline">취소</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">확인</Button>
```

### Pattern 2: 저장/닫기
```tsx
<Button variant="ghost">닫기</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">저장</Button>
```

### Pattern 3: 삭제/취소
```tsx
<Button variant="outline">취소</Button>
<Button variant="destructive">삭제</Button>
```

### Pattern 4: 추가/생성 (단일 버튼)
```tsx
<Button>추가하기</Button> {/* default variant = primary-600 */}
```

## 📝 Badge 색상 규칙

### 상태 표시용 Badge
- **완료**: `bg-green-600` - SectionWrapper 완료 배지
- **진행 중**: `border-primary-600 text-primary-700` - 활성 섹션
- **잠김**: `border-gray-400 text-gray-600` - 비활성 섹션

## 🚀 다음 단계

1. ✅ ValidationModal 배경색 적용 완료
2. ⬜ 5개 버튼 스타일 수정
3. ⬜ CLAUDE.md에 규칙 문서화
4. ⬜ 다른 섹션들에도 동일한 규칙 적용
5. ⬜ 디자인 시스템 테스트 페이지로 검증

## 📌 참고사항

- **primary-600** (#16a34a): 민트 그린, 기본 액션
- **secondary-600** (#ae2620): 레드, 중요 액션
- **primary-50** (#f0fdf7): 부드러운 민트 배경 (모달)
- **destructive**: 파괴적 액션 (삭제 등)

이 규칙은 전체 프로젝트의 UI 일관성을 위해 엄격히 준수되어야 합니다.
