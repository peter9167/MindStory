# MindStory Courseware - Claude Development Guide

이 문서는 Claude가 프로젝트를 이해하고 일관성 있게 개발할 수 있도록 작성된 가이드입니다.

## 📋 목차

1. [프로젝트 개요](#프로젝트-개요)
2. [디자인 시스템](#디자인-시스템)
3. [코드 컨벤션](#코드-컨벤션)
4. [주요 아키텍처](#주요-아키텍처)

---

## 프로젝트 개요

**프로젝트명**: MindStory Courseware
**기술 스택**: Next.js 14, TypeScript, Prisma, PostgreSQL, shadcn/ui, TailwindCSS
**주요 기능**: 학습자를 위한 시간 관리 및 학습 계획 시스템

---

## 디자인 시스템

### 🎨 색상 팔레트

#### Primary (민트 그린) - 기본/긍정적 액션
```css
--color-primary-50: #f0fdf7
--color-primary-100: #dcfce9
--color-primary-200: #bbf7d4
--color-primary-300: #86efb0
--color-primary-400: #4ade84
--color-primary-500: #22c55e
--color-primary-600: #16a34a  /* 주로 사용 */
--color-primary-700: #15803d
--color-primary-800: #166534
--color-primary-900: #14532d
--color-primary-950: #052e16
```

#### Secondary (레드) - 중요/완료/삭제 액션
```css
--color-secondary-50: #fef2f2
--color-secondary-100: #fee2e2
--color-secondary-200: #fecaca
--color-secondary-300: #fca5a5
--color-secondary-400: #f87171
--color-secondary-500: #ef4444
--color-secondary-600: #ae2620  /* 주로 사용 */
--color-secondary-700: #991f1a
--color-secondary-800: #7f1d1a
--color-secondary-900: #6b1d1b
--color-secondary-950: #3a0a09
```

---

### 🔘 버튼 사용 규칙

모든 버튼은 **용도에 따라** 아래 규칙을 **엄격히** 준수해야 합니다.

#### 1. 추가/생성/진입 버튼 → Primary (민트 그린)
**용도**: 새 항목 추가, 세션 생성, 페이지 진입 등
**스타일**: `<Button>` (default variant)
**예시**:
```tsx
// ✅ 올바른 사용
<Button>과목 추가</Button>
<Button>새 세션 시작하기</Button>
<Button>계속하기</Button>

// ❌ 잘못된 사용
<Button className="bg-primary-600">과목 추가</Button>  // 불필요한 중복
```

#### 2. 저장/확인/완료 버튼 → Secondary (레드)
**용도**: 데이터 저장, 확인, 섹션 완료, 제출, 삭제 등 중요한 액션
**스타일**: `className="bg-secondary-600 hover:bg-secondary-700"`
**예시**:
```tsx
// ✅ 올바른 사용
<Button className="bg-secondary-600 hover:bg-secondary-700">
  모두 저장
</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">
  확인
</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">
  완료하기
</Button>

// ❌ 잘못된 사용
<Button className="bg-green-600">완료하기</Button>  // green 사용 금지
<Button>저장</Button>  // default는 추가/생성용
```

#### 3. 삭제 버튼 → Secondary (레드)
**용도**: 항목 삭제, 세션 삭제 등 파괴적 액션
**스타일**: `className="bg-secondary-600 hover:bg-secondary-700"`
**예시**:
```tsx
// ✅ 올바른 사용
<Button className="bg-secondary-600 hover:bg-secondary-700">
  <Trash2 className="h-4 w-4" />
</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">삭제</Button>

// ❌ 잘못된 사용
<Button variant="destructive">삭제</Button>  // secondary 색상 사용
<Button className="bg-red-600">삭제</Button>  // secondary-600 사용
```

#### 4. 취소/닫기 버튼 → Outline
**용도**: 다이얼로그 취소, 모달 닫기 등
**스타일**: `variant="outline"`
**예시**:
```tsx
// ✅ 올바른 사용
<Button variant="outline">취소</Button>
<Button variant="outline">닫기</Button>
<Button variant="outline">편집/보기</Button>  // 모드 전환

// ❌ 잘못된 사용
<Button>취소</Button>  // default는 추가/생성용
<Button variant="ghost">취소</Button>  // ghost는 네비게이션용
```

#### 5. 네비게이션/보조 버튼 → Ghost
**용도**: 섹션 네비게이션, 서브 액션 등
**스타일**: `variant="ghost"`
**예시**:
```tsx
// ✅ 올바른 사용
<Button variant="ghost" onClick={handleNavigate}>
  <ArrowRight className="h-4 w-4" />
</Button>
```

---

### 🎭 버튼 조합 패턴

#### Pattern 1: 확인/취소 다이얼로그
```tsx
<DialogFooter>
  <Button variant="outline">취소</Button>
  <Button className="bg-secondary-600 hover:bg-secondary-700">
    확인
  </Button>
</DialogFooter>
```

#### Pattern 2: 저장/닫기
```tsx
<div className="flex gap-2">
  <Button variant="ghost">닫기</Button>
  <Button className="bg-secondary-600 hover:bg-secondary-700">
    저장
  </Button>
</div>
```

#### Pattern 3: 삭제/취소
```tsx
<AlertDialogFooter>
  <Button variant="outline">취소</Button>
  <Button className="bg-secondary-600 hover:bg-secondary-700">삭제</Button>
</AlertDialogFooter>
```

---

### 📱 모달/Dialog 스타일 규칙

#### ValidationModal (검증 에러)
```tsx
<AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
  {/* primary-50 배경 */}
  <AlertDialogTitle className="text-secondary-600">
    다음 항목을 확인해주세요
  </AlertDialogTitle>
  {/* ... */}
  <AlertDialogAction className="bg-secondary-600 hover:bg-secondary-700">
    확인
  </AlertDialogAction>
</AlertDialogContent>
```

#### AlertDialog (일반 확인)
```tsx
<AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
  {/* primary-50 배경 (옵션) */}
  <AlertDialogFooter>
    <AlertDialogCancel>취소</AlertDialogCancel>
    <AlertDialogAction className="bg-secondary-600 hover:bg-secondary-700">
      확인
    </AlertDialogAction>
  </AlertDialogFooter>
</AlertDialogContent>
```

#### Dialog (생성/수정)
```tsx
<DialogContent>
  {/* 기본 white 배경 */}
  <DialogFooter>
    <Button variant="outline">취소</Button>
    <Button className="bg-secondary-600 hover:bg-secondary-700">
      생성
    </Button>
  </DialogFooter>
</DialogContent>
```

---

### 🏷️ Badge 색상 규칙

```tsx
// 완료 상태
<Badge className="bg-green-600 hover:bg-green-700">
  <CheckCircle className="h-3 w-3 mr-1" />
  완료됨
</Badge>

// 진행 중
<Badge variant="outline" className="border-primary-600 text-primary-700">
  진행 중
</Badge>

// 잠김
<Badge variant="outline" className="border-gray-400 text-gray-600">
  <Lock className="h-3 w-3 mr-1" />
  잠김
</Badge>
```

---

## 코드 컨벤션

### TypeScript
- 모든 컴포넌트는 TypeScript로 작성
- Props는 명시적 타입 정의 필수
- `any` 타입 사용 지양

### React 컴포넌트
- 함수형 컴포넌트 사용
- `'use client'` directive는 클라이언트 컴포넌트에만 명시
- useState, useEffect 등 훅 사용 시 dependency array 명확히 관리

### 파일 구조
```
src/
├── app/                    # Next.js App Router
├── components/
│   ├── ui/                # shadcn/ui 기본 컴포넌트
│   ├── time-management/   # 시간관리 관련 컴포넌트
│   └── ...
├── lib/
│   ├── api/               # API 유틸리티
│   ├── validations/       # Zod 검증 스키마
│   └── utils.ts
├── hooks/                 # Custom React Hooks
└── types/                 # TypeScript 타입 정의
```

---

## 주요 아키텍처

### 시간관리 시스템 - 학습 현황 섹션

학습 현황 섹션은 시간관리의 첫 번째 탭으로, 학습자의 과목별 학습 계획을 입력받는 핵심 기능입니다.

#### 전체 동작 흐름

```
[세션 진입]
      ↓
[1. 기존 데이터 로드]
      ↓
  데이터 있음? → [테이블에 표시] → [편집 모드에서 수정 가능]
      ↓ 데이터 없음
[2. 빈 상태 표시]
      ↓
[사용자가 "과목 추가" 클릭]
      ↓
[3. 새 행 추가 (기본값 포함)]
      ↓
[사용자가 데이터 입력]
      ↓
[4. Optimistic Update로 즉시 UI 반영]
      ↓
  미저장 변경사항 표시: "저장되지 않은 변경사항이 있습니다"
      ↓
[사용자가 "저장" 버튼 클릭]
      ↓
[5. 검증 → 저장 플로우 실행]
      ↓
  성공? → [미저장 표시 제거] → [Toast 성공 메시지]
      ↓ 실패
  [ValidationModal 표시] → [데이터 롤백]
```

#### 편집 모드 vs 보기 모드

**편집 모드 (isEditMode = true)**
- 모든 필드 수정 가능 (Input, Select, DatePicker)
- "과목 추가" 버튼 표시
- "저장" 버튼 표시 (데이터가 1개 이상일 때)
- 각 행에 "삭제" 버튼 표시
- 미저장 변경사항 경고 표시
- 저장 중 오버레이 표시

**보기 모드 (isEditMode = false)**
- 모든 필드 읽기 전용 (텍스트로 표시)
- 추가/저장/삭제 버튼 숨김
- 데이터만 깔끔하게 표시

#### 저장 버튼 vs 완료 버튼

**저장 버튼 (섹션 내부)**
- **위치**: 학습 현황 카드 상단 우측
- **색상**: `bg-secondary-600` (레드)
- **동작**:
  1. 클라이언트 검증 실행
  2. 검증 통과 시 서버에 저장
  3. Toast 성공 메시지 표시
  4. 섹션 상태는 변경 없음 (여전히 편집 가능)
- **용도**: 중간 저장, 임시 저장

**완료 버튼 (페이지 하단)**
- **위치**: 시간관리 페이지 하단
- **색상**: `bg-secondary-600` (레드)
- **동작**:
  1. 모든 섹션의 데이터 검증
  2. 검증 통과 시 모든 섹션 저장
  3. 섹션 상태를 'completed'로 변경
  4. Toast 완료 메시지
  5. 다음 단계로 이동 (프로젝트 계획 등)
- **용도**: 최종 확정, 섹션 완료

#### 주요 상태 관리

```tsx
// useBatchDataHandler가 제공하는 상태
{
  data: StudySubject[];           // 현재 데이터 (Optimistic Update 적용)
  isLoading: boolean;             // 초기 로딩 중
  isSaving: boolean;              // 저장 중
  hasUnsavedChanges: boolean;     // 미저장 변경사항 존재 여부
  addItem: () => void;            // 새 항목 추가
  updateItem: (id, updates) => void;  // 항목 수정
  deleteItem: (id) => Promise<void>;  // 항목 삭제 (확인 후)
  saveAll: () => Promise<Result>;     // 전체 저장
}
```

#### 데이터 흐름 (Optimistic Update)

```
[사용자가 Input 수정]
      ↓
[onChange 이벤트 발생]
      ↓
[updateItem(id, { field: value }) 호출]
      ↓
[1. 즉시 로컬 상태 업데이트] ← Optimistic Update
      ↓
[2. UI에 즉시 반영]
      ↓
[3. hasUnsavedChanges = true]
      ↓
[미저장 경고 표시]
      ↓
... 사용자가 저장 버튼 클릭할 때까지 대기 ...
      ↓
[저장 버튼 클릭]
      ↓
[서버에 변경사항 전송]
      ↓
  성공? → [hasUnsavedChanges = false]
      ↓ 실패
  [로컬 상태 롤백] → [이전 데이터 복원]
```

#### 삭제 동작

```
[사용자가 삭제 버튼 클릭]
      ↓
[확인 AlertDialog 표시]
      ↓
  취소? → 종료
      ↓ 확인
[1. 로컬 상태에서 즉시 제거] ← Optimistic Update
      ↓
[2. hasUnsavedChanges = true]
      ↓
[미저장 경고 표시]
      ↓
[사용자가 저장 버튼 클릭]
      ↓
[서버에 삭제 반영]
```

**⚠️ 중요**: 삭제는 즉시 서버에 반영되지 않고, 저장 버튼 클릭 시에만 서버에 전송됩니다.

### 배치 데이터 핸들러 패턴
시간 관리의 모든 섹션은 `useBatchDataHandler` 훅을 사용하여 CRUD + 배치 저장을 처리합니다.

```tsx
const studyHandler = useBatchDataHandler({
  apiEndpoint: '/api/time-management/study-subjects/batch',
  sessionId,
  defaultItem: createDefaultStudySubject,
  modelName: 'StudySubject',
  validate: validateStudySubjects,
  loadData: studySubjectApi.getAll
});

// 사용
studyHandler.addItem();
studyHandler.updateItem(id, updates);
studyHandler.deleteItem(id);
await studyHandler.saveAll();
```

### Zod 검증 패턴
모든 데이터 검증은 Zod 스키마를 사용하며, 프론트엔드와 백엔드에서 동일한 스키마를 공유합니다.

```tsx
// src/lib/validations/study-subject.ts
export const studySubjectSchema = z.object({
  id: z.string(),
  subject: z.string().min(1, '과목명이 비어있습니다'),
  // ...
});

export const studySubjectCreateSchema = studySubjectSchema.omit({ id: true });
export const studySubjectUpdateSchema = studySubjectSchema.partial().required({ id: true });
```

### 저장/완료 버튼 검증 패턴

모든 섹션의 저장/완료 버튼은 **검증 → 저장** 순서를 엄격히 준수해야 합니다.

#### 핵심 원칙
1. **처음 진입 시에는 검증하지 않음** - 사용자가 편집을 시작할 수 있도록 함
2. **저장/완료 버튼 클릭 시에만 검증** - 실시간 검증 없음
3. **클라이언트 검증 먼저 실행** - 서버 요청 전에 빠른 피드백
4. **검증 실패 시 ValidationModal 표시** - 사용자 친화적 에러 메시지
5. **서버 에러도 동일한 모달 사용** - 일관된 UX

#### 입력값 검사 타이밍

**❌ 하지 말아야 할 것:**
- 페이지 진입 시 자동 검증
- Input/Select onChange 시 실시간 검증
- blur 이벤트에서 필드별 검증
- 타이핑 중 에러 메시지 표시

**✅ 해야 할 것:**
- **오직 저장/완료 버튼 클릭 시에만 검증 실행**
- 사용자가 편집 중일 때는 방해하지 않음
- 저장 시도 시점에만 피드백 제공

#### 저장 버튼 동작 플로우

```
[사용자가 저장 버튼 클릭]
      ↓
[1. 클라이언트 검증 실행]
      ↓
  검증 실패? → [ValidationModal 표시] → 종료
      ↓ 검증 통과
[2. 저장 중 오버레이 표시]
      ↓
[3. 서버 API 호출]
      ↓
  서버 에러? → [ValidationModal 표시] → [자동 롤백] → 종료
      ↓ 저장 성공
[4. 오버레이 숨김]
      ↓
[5. Toast 성공 메시지]
```

#### 완료 버튼 동작 플로우

완료 버튼은 저장 + 섹션 완료 처리를 수행합니다.

```
[사용자가 완료 버튼 클릭]
      ↓
[1. 저장 버튼과 동일한 검증/저장 프로세스]
      ↓
  저장 실패? → 종료 (섹션 완료 안 됨)
      ↓ 저장 성공
[2. 섹션 상태를 'completed'로 업데이트]
      ↓
[3. Toast 완료 메시지]
      ↓
[4. 다음 섹션으로 자동 이동 (옵션)]
```

#### UI 피드백 요소

**1. 미저장 변경사항 표시**
```tsx
{isEditMode && studyHandler.hasUnsavedChanges && (
  <div className="text-xs text-orange-600 flex items-center gap-1">
    <AlertCircle className="h-3 w-3" />
    저장되지 않은 변경사항이 있습니다
  </div>
)}
```

**2. 저장 중 오버레이**
```tsx
{studyHandler.isSaving && (
  <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
    <div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3 border">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      <span className="text-sm font-medium">저장 중...</span>
    </div>
  </div>
)}
```

**3. 저장 버튼 상태**
```tsx
<Button
  onClick={handleSaveAll}
  disabled={studyHandler.isSaving}
  className="bg-secondary-600 hover:bg-secondary-700 disabled:opacity-50"
>
  {studyHandler.isSaving ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin" />
      <span>저장 중...</span>
    </>
  ) : (
    <>
      <Save className="h-4 w-4" />
      <span>저장</span>
    </>
  )}
</Button>
```

#### 구현 예시 (StudyStatusSection 참고)

```tsx
// 1. ValidationModal state 준비
const [validationModal, setValidationModal] = useState<{
  isOpen: boolean;
  title: string;
  items: string[];
}>({
  isOpen: false,
  title: '',
  items: []
});

// 2. 저장 핸들러에서 검증 → 저장
const handleSaveAll = async () => {
  // ① 클라이언트 검증 실행
  const validationResult = validateStudySubjects(studyHandler.data);

  if (!validationResult.isValid) {
    // 클라이언트 검증 실패 → 모달 표시
    setValidationModal({
      isOpen: true,
      title: '학습 현황 저장 불가',
      items: validationResult.missingItems
    });
    return;
  }

  // ② 서버 저장 진행
  const saveResult = await studyHandler.saveAll();

  // ③ 서버 에러 처리
  if (!saveResult.success && saveResult.serverErrors) {
    setValidationModal({
      isOpen: true,
      title: '학습 현황 저장 실패',
      items: saveResult.serverErrors
    });
  }
};

// 3. ValidationModal 렌더링
<ValidationModal
  isOpen={validationModal.isOpen}
  onClose={() => setValidationModal(prev => ({ ...prev, isOpen: false }))}
  title={validationModal.title}
  items={validationModal.items}
/>
```

#### ValidationModal 특징 및 디자인

**디자인 스펙:**
- **배경색**: `bg-[#f0fdf7]` (primary-50) - 부드러운 민트 배경
- **테두리**: `border-[#dcfce9]` (primary-100) - 연한 민트 테두리
- **제목 색상**: `text-secondary-600` (레드) - 주의를 끄는 레드 제목
- **확인 버튼**: `bg-secondary-600 hover:bg-secondary-700` (레드)
- **항목별 그룹화**: "N번째 항목: 필드명" 형식 자동 파싱

**사용 시나리오:**
1. **클라이언트 검증 실패**: 필수 필드 누락, 형식 오류 등
2. **서버 검증 실패**: 데이터베이스 제약조건 위반, 비즈니스 로직 에러
3. **서버 에러**: 네트워크 오류, 서버 내부 오류

**모달 표시 예시:**
```
┌─────────────────────────────────────┐
│  ⚠️ 학습 현황 저장 불가              │
│                                     │
│  다음 항목을 확인해주세요:           │
│                                     │
│  • 1번째 항목: 과목명이 비어있습니다 │
│  • 1번째 항목: 교재명이 비어있습니다 │
│  • 2번째 항목: 시작일이 필요합니다   │
│                                     │
│                       [확인]        │
└─────────────────────────────────────┘
```

#### 검증 함수 요구사항

모든 검증 함수는 다음 형식을 반환해야 합니다:

```tsx
{
  hasData: boolean;        // 데이터가 있는지 여부
  isValid: boolean;        // 검증 통과 여부
  missingItems: string[];  // 에러 메시지 배열
}
```

**검증 메시지 형식 규칙:**

1. **단일 항목 검증** (프로젝트 기본 정보 등)
   - 형식: `"필드명이 비어있습니다"`
   - 예시:
     ```typescript
     if (!item.projectName?.trim()) missingItems.push('프로젝트명이 비어있습니다');
     if (!item.strategy?.trim()) missingItems.push('전략이 비어있습니다');
     ```

2. **배열 항목 검증** (목표, 계획 등)
   - 형식: `"N번째 항목: 필드명이 비어있습니다"`
   - 예시:
     ```typescript
     items.forEach((item, index) => {
       if (!item.category?.trim()) missingItems.push(`${index + 1}번째 목표: 카테고리가 비어있습니다`);
       if (!item.goal?.trim()) missingItems.push(`${index + 1}번째 목표: 목표가 비어있습니다`);
     });
     ```

3. **배열 자체 검증** (최소 개수 등)
   - 형식: `"항목명을 추가해주세요"`
   - 예시:
     ```typescript
     if (!hasData) {
       missingItems.push('프로젝트 목표를 추가해주세요');
       return { hasData, isValid: false, missingItems };
     }
     ```

4. **날짜/형식 검증**
   - 형식: `"N번째 항목: 구체적인 오류 설명"`
   - 예시:
     ```typescript
     if (startDate > endDate) {
       missingItems.push(`${index + 1}번째 계획: 시작일이 종료일보다 늦습니다`);
     }
     ```

**❌ 잘못된 형식:**
- `"N번째 항목의 필드명"` (조사 '의' 사용)
- `"필드명"` (단독 필드명만 표시)
- `"N번째 항목"` (필드명 누락)

**✅ 올바른 형식:**
- `"필드명이 비어있습니다"` (단일 항목)
- `"N번째 항목: 필드명이 비어있습니다"` (배열 항목)
- `"항목명을 추가해주세요"` (배열 자체)

**예시:**
```tsx
export function validateStudySubjects(data: StudySubject[]): ValidationResult {
  const missingItems: string[] = [];

  data.forEach((item, index) => {
    if (!item.subject) {
      missingItems.push(`${index + 1}번째 항목: 과목명이 비어있습니다`);
    }
    if (!item.textbook) {
      missingItems.push(`${index + 1}번째 항목: 교재명이 비어있습니다`);
    }
    // ... 추가 검증
  });

  return {
    hasData: data.length > 0,
    isValid: missingItems.length === 0,
    missingItems
  };
}
```

### 에러 처리
- 서버 에러는 `{ success: boolean, serverErrors?: string[] }` 형태로 반환
- 검증 실패 시 `ValidationModal`로 사용자 친화적 에러 표시
- 저장 실패 시 자동 롤백

---

## 🚨 중요 규칙

### 디자인 규칙

1. **버튼 색상은 용도에 따라 엄격히 구분**
   - 추가/생성 → primary (민트)
   - 저장/확인/삭제 → secondary (레드)
   - 취소 → outline

2. **console.log 사용 금지**
   - 디버깅 완료 후 모든 console 제거
   - 에러는 toast 또는 ValidationModal로 표시

### 데이터 처리 규칙

3. **모든 변경사항은 저장 버튼 클릭 시에만 서버 전송**
   - Optimistic Update 사용 (즉시 UI 반영)
   - 저장 실패 시 자동 롤백
   - 삭제도 저장 버튼 클릭 전까지는 서버에 반영 안 됨

4. **입력값 검증은 저장/완료 버튼 클릭 시에만 실행**
   - onChange, onBlur 등에서 검증 금지
   - 페이지 진입 시 검증 금지
   - 사용자가 편집 중일 때 방해하지 않음

5. **완료 버튼은 검증 → 저장 → 완료 처리 순서**
   - 클라이언트 검증 먼저 실행
   - 검증 통과 후 서버 저장
   - 저장 성공 후 섹션 상태 변경

### UI 피드백 규칙

6. **미저장 변경사항 표시 필수**
   - `hasUnsavedChanges`가 true일 때 경고 메시지 표시
   - 오렌지 색상 (`text-orange-600`) 사용
   - AlertCircle 아이콘과 함께 표시

7. **저장 중 UI 피드백 필수**
   - 저장 버튼에 Loader2 애니메이션 표시
   - 테이블에 반투명 오버레이 표시 (옵션)
   - 버튼 disabled 상태로 변경

8. **검증 실패 시 ValidationModal 사용**
   - Toast가 아닌 Modal로 상세 에러 표시
   - 항목별 에러 메시지 그룹화
   - 사용자가 확인 버튼 클릭할 때까지 표시

### 아키텍처 규칙

9. **useBatchDataHandler 훅 사용 필수**
   - 모든 시간관리/프로젝트 계획 섹션에서 사용
   - 직접 API 호출 금지
   - 제공되는 메서드만 사용 (addItem, updateItem, deleteItem, saveAll)

10. **Zod 스키마는 프론트/백엔드 공유**
    - `src/lib/validations`에 정의
    - API 라우트에서 동일한 스키마 사용
    - 검증 로직 중복 작성 금지

---

## 📚 참고 자료

- [shadcn/ui 문서](https://ui.shadcn.com/)
- [Zod 문서](https://zod.dev/)
- [Next.js 14 문서](https://nextjs.org/docs)
- [Prisma 문서](https://www.prisma.io/docs)

---

**작성일**: 2025-10-17
**최종 수정일**: 2025-10-17 (v2 - 학습 현황 섹션 상세 추가)
