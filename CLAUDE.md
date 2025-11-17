# MindStory Courseware - Claude Development Guide

이 문서는 Claude가 프로젝트를 이해하고 일관성 있게 개발할 수 있도록 작성된 가이드입니다.

## 📋 목차

1. [프로젝트 개요](#프로젝트-개요)
2. [디자인 시스템](#디자인-시스템)
3. [코드 컨벤션](#코드-컨벤션)
4. [주요 아키텍처](#주요-아키텍처)
5. [UI 최적화 패턴](#ui-최적화-패턴)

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
**용도**: 데이터 저장, 확인, 섹션 완료, 제출, 삭제 등 중요한 작업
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
**용도**: 항목 삭제, 세션 삭제 등 파괴적 작업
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
**용도**: 섹션 네비게이션, 서브 작업 등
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

### 🎛️ 컴포넌트 표준 스타일

모든 입력 컴포넌트는 일관된 스타일을 사용하여 통일성을 유지합니다.

#### 표준 스타일 규칙

**1. 정렬**
- 모든 컴포넌트: `text-center` (텍스트 중앙 정렬)
- Select/Button 컴포넌트: `justify-center` 추가 (flex 아이템 중앙 정렬)

**2. Placeholder 색상**
- 색상: `placeholder:text-gray-500` (rgb(107 114 128))
- Select의 경우: `data-[placeholder]:text-gray-500`

**3. Focus Ring**
- 모든 컴포넌트: `focus-visible:ring-0` (포커스 링 제거)
- 깔끔한 UI를 위해 기본 ring 제거

**4. Border**
- 모든 폼 컴포넌트: `border-gray-700` (진한 회색)
- Input, Textarea, Select 모두 동일한 border 색상 사용

#### 적용된 컴포넌트

**기본 입력 컴포넌트:**
```tsx
// Input
<Input className="border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0" />

// Textarea
<Textarea className="border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0" />

// Select
<SelectTrigger className="border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0">
  <SelectValue placeholder="선택하세요" />
</SelectTrigger>
```

**Debounced 컴포넌트:**
```tsx
// DebouncedInput
<DebouncedInput className="text-center placeholder:text-gray-500" />

// DebouncedTextarea
<DebouncedTextarea className="text-center placeholder:text-gray-500" />
```

**복합 컴포넌트:**
```tsx
// DatePicker
<Button className="justify-center text-center" />

// SubjectSelect
// Select 모드: data-[placeholder]:text-gray-500
// Input 모드: placeholder:text-gray-500
```

**시간관리 컴포넌트:**
```tsx
// TimePicker (사용 빈도: 최상 - 10회)
<Button className="justify-center text-center focus-visible:ring-0 text-gray-400 text-xs" />

// DateRangePicker (사용 빈도: 중 - 2회)
// 시작일/종료일 버튼 모두 적용
<Button className="justify-center text-center focus-visible:ring-0 text-gray-400 text-xs" />

// MultiDateSelector (사용 빈도: 중 - 2회)
<Button className="justify-center text-center focus-visible:ring-0 text-gray-400 text-xs" />

// SubjectCombobox (사용 빈도: 하 - 1회)
<Button className="focus-visible:ring-0" />

// ActivityCombobox (일정관리/자기관찰 전용)
<SelectTrigger className="justify-center text-center border-gray-700 focus-visible:ring-0 data-[placeholder]:text-gray-500 data-[placeholder]:text-xs" />
```

---

### 📊 테이블 표준 색상

모든 테이블은 민트/흰색/회색 톤으로 통일합니다.

#### 표준 색상 정의

**1. Header (테이블 헤더)**
- 배경: `bg-[#3d7a5e]` (진한 녹색/틸)
- 높이: `py-3.5`
- 테두리: `border-gray-300` (회색)
- 텍스트: `text-white` (흰색)
- 헤더 셀 사이 세로 border: `border-r border-gray-300` (마지막 셀 제외)

**2. Border (테두리)**
- 모든 테두리: `border-gray-300` (회색)

**3. Cell (데이터 셀)**
- 배경: `bg-white` (흰색)
- 텍스트: `text-gray-800` (약간 연한 검정색)
- View mode 높이: `py-4`
- Edit mode: 컴포넌트 기본 padding 사용
- **세로 border**: 기본적으로 없음 (표준)
  - ✅ **표준 (과목별 학습 현황)**: Body 셀에 세로 border 없음 - 깔끔한 느낌
  - ⚠️ **예외 (학교 시간표)**: Body 셀에도 세로 border 있음 (`border-l border-r`) - 그리드 형태

**4. Row (행)**
- Hover: `hover:bg-primary-50/30` (연한 민트 투명)

**5. Row Header (행 헤더)** - 학교 시간표 전용
- 배경: `bg-white` (흰색)
- 높이: `py-3`
- 텍스트: `text-gray-800`

#### 적용 예시

```tsx
// ⚠️ 예외 케이스: SchoolTimetableSection (Body 셀에도 세로 border 있음)
<div className="border-r border-l border-t border-gray-300 rounded-md">
  <table className="border-collapse">
    <thead>
      <tr className="bg-[#3d7a5e]">
        <th className="border-b border-r border-gray-300 py-3.5 px-3 text-center text-sm font-semibold text-white">교시</th>
        <th className="border-b border-r border-gray-300 py-3.5 px-3 text-center text-sm font-semibold text-white">월요일</th>
        <th className="border-b border-gray-300 py-3.5 px-3 text-center text-sm font-semibold text-white">화요일</th>
      </tr>
    </thead>
    <tbody>
      <tr className="hover:bg-primary-50/30">
        <td className="border-b border-r border-gray-300 py-3 px-3 text-center text-sm font-medium text-gray-800 bg-white">1</td>
        {/* 예외: Body 셀에도 border-l border-r 있음 (그리드 형태) */}
        <td className="border-b border-l border-r border-gray-300 bg-white">
          <div className="py-4 px-4 text-sm text-gray-800 text-center">국어</div>
        </td>
        <td className="border-b border-r border-gray-300 bg-white">
          <div className="py-4 px-4 text-sm text-gray-800 text-center">수학</div>
        </td>
      </tr>
    </tbody>
  </table>
</div>

// ✅ 표준: StudyStatusTable (Body 셀에는 세로 border 없음)
<div className="border border-gray-300 rounded-md">
  <Table className="border-collapse">
    <TableHeader>
      <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
        {/* Header에만 세로 border */}
        <TableHead className="text-center px-2 py-3.5 text-white border-r border-gray-300">과목</TableHead>
        <TableHead className="text-center px-2 py-3.5 text-white">교재명</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow className="hover:bg-primary-50/30 border-b border-gray-300">
        {/* Body에는 세로 border 없음 (표준) */}
        <TableCell className="text-center px-2 bg-white">
          <div className="text-sm text-gray-800 py-4">{item.subject}</div>
        </TableCell>
        <TableCell className="text-center px-2 bg-white">
          <div className="text-sm text-gray-800 py-4">{item.textbookName}</div>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
</div>
```

#### 모바일 카드 뷰 (반응형) - 표준 스타일

모든 모바일 카드 뷰는 일관된 스타일을 사용합니다.

**표준 스타일 정의:**

1. **카드 제목 (요일, 섹션명 등)**
   - 스타일: `text-base font-bold text-gray-800 mb-2`
   - 예시: "월요일", "1번째 과목" 등

2. **Label (필드명)**
   - 스타일: `text-xs font-semibold text-gray-600 mb-1.5 block`
   - 효과: 작고 진한 회색으로 필드명 역할 명확화
   - 예시: "과목 *", "교시:", "교재명 *" 등

3. **값 (보기 모드)**
   - 스타일: `text-sm text-gray-900 font-medium`
   - 효과: 크고 진한 검정색으로 데이터 강조
   - 예시: 입력된 과목명, 교재명 등

4. **카드 컨테이너**
   - 스타일: `rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm`
   - 배경: 흰색, 그림자 추가

**적용 예시:**

```tsx
// 과목별 학습 현황 모바일 카드
<div className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
  {/* 과목 */}
  <div>
    <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
      과목 <span className="text-yellow-400">*</span>
    </Label>
    {isEditMode ? (
      <SubjectSelect ... />
    ) : (
      <div className="text-sm text-gray-900 font-medium">
        {item.subject || '-'}
      </div>
    )}
  </div>
</div>

// 학교 시간표 모바일 카드
<Card className="p-4 gap-2 bg-white border-0">
  <h3 className="text-base font-bold text-gray-800 mb-2">
    월요일
  </h3>
  <div className="space-y-2">
    <div className="flex items-center gap-2">
      <Label className="w-16 text-xs font-semibold text-gray-600">1교시:</Label>
      <div className="flex-1 text-sm text-gray-900 font-medium">
        국어
      </div>
    </div>
  </div>
</Card>
```

**모바일 버튼 레이아웃 (세로 배치):**

모바일에서는 버튼을 세로로 배치하여 가독성과 터치 편의성을 확보합니다.

```tsx
// ✅ 올바른 사용 (모바일: 세로, 데스크톱: 가로)
<div className="flex flex-col gap-2 w-full md:w-auto">
  <Button className="w-full">세션 불러오기</Button>
  <Button className="w-full">과목 추가</Button>
</div>

// 학교 시간표 헤더 버튼
<div className="flex flex-col gap-2 w-full">
  <Button variant="outline" className="w-full">전체 초기화</Button>
  <Button className="w-full">교시 수 설정</Button>
</div>

// ❌ 잘못된 사용 (모바일에서 버튼이 작아지거나 넘침)
<div className="flex gap-2">
  <Button className="flex-1">버튼1</Button>
  <Button className="flex-1">버튼2</Button>
</div>
```

**핵심 원칙:**
- Header는 항상 `bg-[#3d7a5e]` (진한 녹색/틸) + `text-white` (흰색 텍스트)
- Header 셀 사이: `border-r border-gray-300` (마지막 셀 제외)
- Data cell은 항상 `bg-white` + `text-gray-800`
- **Body 셀 세로 border**: 기본적으로 없음 (표준 = 과목별 학습 현황)
  - 예외: 학교 시간표만 Body에도 세로 border 사용 (그리드 형태)
- Border는 모두 `border-gray-300`
- Hover는 `hover:bg-primary-50/30` (연한 민트 투명)
- **모바일 카드 뷰**: Label과 값의 스타일 명확히 구분
- **모바일 버튼**: 세로 배치 (`flex-col`), 전체 너비 (`w-full`)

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

#### 전체 동작 흐름 (Auto-save 방식)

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
[4. 즉시 UI 반영]
      ↓
[5. 1초 후 자동 저장] ← Auto-save
      ↓
["모두 저장됨" 표시 (2초간)]
      ↓
[계속 편집 가능 - 저장 걱정 없음]
```

#### 편집 모드 vs 보기 모드

**편집 모드 (isEditMode = true)**
- 모든 필드 수정 가능 (Input, Select, DatePicker)
- "과목 추가" 버튼 표시
- 각 행에 "삭제" 버튼 표시
- Auto-save 상태 표시 (저장 중... / 모두 저장됨)
- **저장 버튼 없음** (자동 저장되므로)

**보기 모드 (isEditMode = false)**
- 모든 필드 읽기 전용 (텍스트로 표시)
- 추가/삭제 버튼 숨김
- 데이터만 깔끔하게 표시

#### 완료 버튼

**완료 버튼 (페이지 하단 - SectionWrapper 내부)**
- **위치**: 각 섹션 하단
- **색상**: `bg-secondary-600` (레드)
- **동작**:
  1. 클라이언트 검증 실행
  2. 검증 통과 시 섹션 상태를 'completed'로 변경
  3. 다음 섹션 활성화
  4. Toast 완료 메시지
- **용도**: 섹션 완료 확정 (데이터는 이미 자동 저장되어 있음)

#### 주요 상태 관리

```tsx
// useAutoSave가 제공하는 상태
{
  data: StudySubject[];           // 현재 데이터
  isLoading: boolean;             // 초기 로딩 중
  isSaving: boolean;              // 자동 저장 중
  addItem: () => void;            // 새 항목 추가
  updateItem: (id, updates) => void;  // 항목 수정
  deleteItem: (id) => void;       // 항목 삭제 (확인 후)
  saveNow: () => Promise<void>;   // 즉시 저장 (필요시)
  checkSaveStatus: () => Promise<ValidationResult>;  // 검증
}
```

#### Auto-save 데이터 흐름

```
[사용자가 Input 수정]
      ↓
[onChange 이벤트 발생]
      ↓
[updateItem(id, { field: value }) 호출]
      ↓
[1. 즉시 로컬 상태 업데이트]
      ↓
[2. UI에 즉시 반영]
      ↓
[3. Debounce 타이머 시작 (1초)]
      ↓
  계속 입력? → 타이머 리셋
      ↓ 1초간 입력 없음
[4. 자동으로 서버에 저장]
      ↓
[5. "모두 저장됨" 표시 (2초간)]
      ↓
[자동으로 사라짐]
```

**핵심 원칙:**
- 불완전한 데이터도 자동 저장 가능
- 검증은 완료 버튼에서만 실행
- 사용자는 저장에 신경 쓰지 않고 편집에만 집중

#### 삭제 동작

```
[사용자가 삭제 버튼 클릭]
      ↓
[확인 AlertDialog 표시]
      ↓
  취소? → 종료
      ↓ 확인
[1. 로컬 상태에서 즉시 제거]
      ↓
[2. 1초 후 자동 저장]
      ↓
[서버에 삭제 반영]
```

**⚠️ 중요**: 삭제도 자동 저장되므로 별도 저장 버튼 불필요

### Auto-save 패턴
시간 관리의 학습 현황 섹션은 `useAutoSave` 훅을 사용하여 자동 저장을 처리합니다.

```tsx
const studyHandler = useAutoSave({
  sessionId,
  defaultItem: createDefaultStudySubject,
  validate: validateStudySubjects,
  loadData: studySubjectApi.getAll,
  saveData: studySubjectApi.saveAll,
  debounceMs: 1000  // 1초 (옵션, 기본값 1000)
});

// 사용
studyHandler.addItem();              // 항목 추가 → 1초 후 자동 저장
studyHandler.updateItem(id, updates);  // 항목 수정 → 1초 후 자동 저장
studyHandler.deleteItem(id);         // 항목 삭제 → 1초 후 자동 저장
await studyHandler.saveNow();        // 즉시 저장 (필요시)
```

### 클라이언트 UUID 생성 패턴

**모든 새 항목은 클라이언트에서 실제 UUID를 생성합니다.** 임시 ID(`temp-`)를 사용하지 않습니다.

#### 왜 클라이언트에서 UUID를 생성하는가?

**문제 상황 (과거 방식):**
```
[사용자가 "추가" 클릭]
      ↓
[임시 ID 생성: temp-1234567890]
      ↓
[1초 후 서버 저장 → DB에서 실제 UUID 생성]
      ↓
[서버에서 데이터 다시 가져오기 (GET 요청)]
      ↓
[임시 ID → 실제 UUID 교체]

문제:
❌ 매번 저장 시 불필요한 GET 요청 (서버 부하 2배)
❌ "저장 중" ↔ "모두 저장됨" 계속 깜빡임
❌ 관계 참조 불가 (StudyPlan에서 ProjectGoal의 임시 ID 참조 시 에러)
❌ 네트워크 지연 시 UX 나쁨
```

**해결 방법 (클라이언트 UUID):**
```
[사용자가 "추가" 클릭]
      ↓
[실제 UUID 생성: 550e8400-e29b-41d4-a716-446655440000]
      ↓
[1초 후 서버 저장 (PUT만)]
      ↓
[완료] (reload 불필요)

장점:
✅ 서버 요청 50% 감소 (PUT만, GET 제거)
✅ 안정적인 "모두 저장됨" 표시 (Google Docs 스타일)
✅ 즉시 관계 참조 가능 (실제 UUID이므로)
✅ 응답 속도 2배 향상
```

#### 구현 방법

**1. 패키지 설치:**
```bash
npm install uuid
```

**2. defaultItem 생성 함수에서 UUID 사용:**
```tsx
import { v4 as uuidv4 } from 'uuid';

// ❌ 과거 방식 (임시 ID)
export const createDefaultProjectGoal = (): ProjectGoal => ({
  id: `temp-${Date.now()}`,  // 임시 ID
  category: '',
  goal: '',
  confirmed: false
});

// ✅ 현재 방식 (실제 UUID)
export const createDefaultProjectGoal = (): ProjectGoal => ({
  id: uuidv4(),  // 실제 UUID
  category: '',
  goal: '',
  confirmed: false
});
```

**3. useAutoSave에서 reload 제거:**
```tsx
const autoSave = useCallback(async () => {
  try {
    setIsSaving(true);
    await config.saveData(config.sessionId, data);
    // ✅ reload 제거 (클라이언트 UUID 사용하므로)
  } catch (error) {
    console.error('Auto-save failed:', error);
  } finally {
    setIsSaving(false);
  }
}, [data, config.sessionId, config.saveData]);
```

**4. 서버는 클라이언트 UUID 그대로 사용:**
```typescript
// 클라이언트에서 받은 UUID를 그대로 DB에 저장
await prisma.projectGoal.createMany({
  data: validatedData.map((item: any) => ({
    id: item.id,  // 클라이언트 UUID 그대로 사용
    category: item.category,
    goal: item.goal
  }))
});
```

#### 업계 표준 비교

| 서비스 | ID 생성 방식 | Auto-save 후 동작 |
|--------|------------|-----------------|
| **Google Docs** | 서버 생성 + 응답에 ID 반환 | Reload 안 함 |
| **Notion** | 클라이언트 UUID | Reload 안 함 |
| **Trello** | 클라이언트 UUID | Reload 안 함 |
| **Figma** | 클라이언트 UUID | Reload 안 함 |
| **우리 프로젝트** | **클라이언트 UUID** ✅ | **Reload 안 함** ✅ |

**결론:** 클라이언트 UUID 생성은 Notion, Trello, Figma 등 주요 서비스에서 사용하는 표준 패턴입니다.

#### UUID 충돌 가능성

UUID v4의 충돌 확률: **1 / 2^122 ≈ 1 / 5.3 × 10^36**

실용적 의미:
- 매초 10억 개의 UUID를 생성해도 충돌 확률: **0.0000000001%**
- 사실상 충돌 불가능

### Zod 검증 패턴
모든 데이터 검증은 Zod 스키마를 사용하며, 프론트엔드와 백엔드에서 동일한 스키마를 공유합니다.

```tsx
// src/lib/validations/study-subject.ts
export const studySubjectSchema = z.object({
  id: z.string(),
  subject: z.string().min(1, '과목이 비어있습니다'),
  // ...
});

export const studySubjectCreateSchema = studySubjectSchema.omit({ id: true });
export const studySubjectUpdateSchema = studySubjectSchema.partial().required({ id: true });
```

### 완료 버튼 검증 패턴

모든 섹션의 완료 버튼은 **검증 → 완료** 순서를 엄격히 준수해야 합니다.

#### 핵심 원칙
1. **처음 진입 시에는 검증하지 않음** - 사용자가 편집을 시작할 수 있도록 함
2. **완료 버튼 클릭 시에만 검증** - 실시간 검증 없음
3. **클라이언트 검증 먼저 실행** - 서버 요청 전에 빠른 피드백
4. **검증 실패 시 ValidationModal 표시** - 사용자 친화적 에러 메시지
5. **데이터는 이미 자동 저장되어 있음** - 완료 버튼은 섹션 상태만 변경

#### 입력값 검사 타이밍

**❌ 하지 말아야 할 것:**
- 페이지 진입 시 자동 검증
- Input/Select onChange 시 실시간 검증
- blur 이벤트에서 필드별 검증
- 타이핑 중 에러 메시지 표시

**✅ 해야 할 것:**
- **오직 완료 버튼 클릭 시에만 검증 실행**
- 사용자가 편집 중일 때는 방해하지 않음
- 완료 시도 시점에만 피드백 제공

#### 완료 버튼 동작 플로우 (Auto-save 방식)

```
[사용자가 완료 버튼 클릭]
      ↓
[1. 클라이언트 검증 실행]
      ↓
  검증 실패? → [ValidationModal 표시] → 종료
      ↓ 검증 통과
[2. 섹션 상태를 'completed'로 업데이트]
      ↓
[3. 다음 섹션 활성화]
      ↓
[4. Toast 완료 메시지]
      ↓
[5. 다음 섹션으로 자동 스크롤]
```

**핵심 차이점:**
- 데이터는 이미 자동 저장되어 있음
- 서버 저장 단계 없음
- 검증만 통과하면 즉시 완료 처리

#### UI 피드백 요소

**1. Auto-save 상태 표시**
```tsx
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';

<AutoSaveIndicator isSaving={studyHandler.isSaving} />
// "저장 중..." 또는 "모두 저장됨" 자동 표시
```

**2. 완료 버튼 상태**
```tsx
<Button
  onClick={handleComplete}
  disabled={isSaving}
  className="bg-secondary-600 hover:bg-secondary-700"
>
  <CheckCircle className="h-4 w-4" />
  <span>완료</span>
</Button>
```

#### 구현 예시 (SessionBasedTimeManagement 참고)

```tsx
// 섹션 완료 핸들러
const handleSectionComplete = async (sectionName: keyof SessionProgressState) => {
  if (!sessionData) return;

  setSectionSaving(prev => ({ ...prev, [sectionName]: true }));

  try {
    const handler = sectionHandlersRef.current[sectionName];

    if (handler) {
      // 1. 클라이언트 검증 실행
      const validationResult = await handler.checkSaveStatus();

      if (!validationResult.isValid) {
        // 검증 실패 모달 표시
        setValidationModal({
          isOpen: true,
          title: `${getSectionTitle(sectionName)} 완료 불가`,
          items: validationResult.missingItems
        });
        setSectionSaving(prev => ({ ...prev, [sectionName]: false }));
        return;
      }
    }

    // 2. 섹션 완료 처리 (데이터는 이미 저장되어 있음)
    const updatedSession = await timeManagementSessionsApi.update(sessionId, {
      [`${sectionName}Completed`]: true,
      currentStep: Math.min(sessionData.currentStep + 1, 7)
    });

    setSessionData(updatedSession);
    toast.success(`${getSectionTitle(sectionName)} 섹션이 완료되었습니다!`);

  } catch (error) {
    toast.error('완료 상태 저장에 실패했습니다.');
  } finally {
    setSectionSaving(prev => ({ ...prev, [sectionName]: false }));
  }
};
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
│  • 1번째 항목: 과목이 비어있습니다 │
│  • 1번째 항목: 교재명(출판사)이 비어있습니다 │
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
      missingItems.push(`${index + 1}번째 항목: 과목이 비어있습니다`);
    }
    if (!item.textbook) {
      missingItems.push(`${index + 1}번째 항목: 교재명(출판사)이 비어있습니다`);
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
- 검증 실패 시 `ValidationModal`로 사용자 친화적 에러 표시
- Auto-save 실패 시 콘솔 에러 로그 (사용자에게 표시 안 함)
- 완료 버튼 검증 실패 시 ValidationModal로 피드백

### DB 저장 패턴

Auto-save 시스템에서 사용하는 DB 저장 패턴은 **Upsert 패턴으로 통일**되어 있습니다.

#### 패턴 비교

| 패턴 | 사용 대상 | 성능 | 동시성 안전 | 데이터 무결성 |
|------|----------|------|-----------|-------------|
| **Upsert** ✅ | 모든 Auto-save API | ⚡⚡ | ✅ 높음 | ✅ 100% |
| createMany ⚠️ | 대규모 배치 작업용 | ⚡⚡⚡ | ⚠️ 낮음 | ⚠️ 동시 접속 시 손실 |

#### Upsert 패턴 (표준)

**특징:**
- 클라이언트 UUID 사용 (클라이언트에서 `uuidv4()` 생성)
- 동시성 100% 안전 (UUID 기반 충돌 방지)
- 저장 후 reload 불필요 (클라이언트 상태가 최신)
- 관계 참조 즉시 가능 (실제 UUID 사용)

**장점:**
- ✅ 데이터 무결성 100% 보장
- ✅ 동시 접속 시 데이터 손실 방지
- ✅ 변경분만 처리 (효율적)
- ✅ 코드 일관성 유지
- ✅ 미래 확장성 (관계 추가 시 변경 불필요)

**성능:**
- 10개 항목: ~150ms (체감 불가, 백그라운드 작업)
- Auto-save는 사용자가 기다리지 않음

**문제 (Delete-All 패턴):**
```
Time    User A                User B
----    ------                ------
T1      DELETE all goals
T2                            DELETE all goals
T3      INSERT [A, B, C]
T4                            INSERT [X, Y, Z]
T5      결과: [A,B,C,X,Y,Z] ❌ 데이터 중복!
```

**Upsert 패턴 코드:**
```typescript
// 모든 Auto-save API에서 동일한 패턴 사용
await prisma.$transaction(async (tx) => {
  if (validatedData.length > 0) {
    // 1. 클라이언트에 없는 기존 데이터만 삭제 (사용자가 삭제한 항목)
    const clientIds = validatedData.map(item => item.id);
    await tx.studySubject.deleteMany({
      where: {
        userId,
        sessionId,
        id: { notIn: clientIds }
      }
    });

    // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
    await Promise.all(
      validatedData.map(item =>
        tx.studySubject.upsert({
          where: { id: item.id },
          update: {
            subject: item.subject?.trim() || '',
            textbook: item.textbook?.trim() || ''
            // ... 다른 필드
          },
          create: {
            id: item.id,  // 클라이언트 UUID 보존
            userId,
            sessionId,
            subject: item.subject?.trim() || '',
            textbook: item.textbook?.trim() || ''
            // ... 다른 필드
          }
        })
      )
    );
  } else {
    // 데이터가 없으면 전체 삭제
    await tx.studySubject.deleteMany({
      where: { userId, sessionId }
    });
  }
});
```

#### createMany 패턴 (참고용 - Auto-save에서는 사용 안 함)

**사용 조건:**
- 대규모 배치 작업 (10,000건 이상)
- 데이터 마이그레이션, 초기 시드
- 동시성 없음 (단일 프로세스)
- 데이터 복구 가능

**코드:**
```typescript
// 대규모 배치 작업용 (Auto-save에서는 사용하지 않음)
await tx.studySubject.deleteMany({ where: { userId, sessionId } });
await tx.studySubject.createMany({ data: validatedData });
```

#### 실제 적용 (모든 Auto-save API)

**학습 현황 섹션:**
| API 엔드포인트 | 메서드 | 패턴 |
|--------------|--------|------|
| `/api/time-management/study-subjects` | PUT | Upsert ✅ |

**프로젝트 계획 섹션:**
| API 엔드포인트 | 메서드 | 패턴 |
|--------------|--------|------|
| `/api/time-management/project-goals` | PUT | Upsert ✅ |
| `/api/time-management/study-plans` | PUT | Upsert ✅ |
| `/api/time-management/other-plans` | PUT | Upsert ✅ |
| `/api/time-management/project-plans` | POST | Upsert ✅ |

**전략과목 선정 섹션:**
| API 엔드포인트 | 메서드 | 패턴 |
|--------------|--------|------|
| `/api/time-management/strategic-subjects` | PUT | Upsert ✅ |
| `/api/time-management/strategic-subject-plans` | PUT | Upsert ✅ |
| `/api/time-management/other-subjects` | PUT | Upsert ✅ |
| `/api/time-management/exam-scopes` | PUT | Upsert ✅ |
| `/api/time-management/strategic-subject-selections` | POST/PUT | Upsert ✅ |

**고정 시간표 섹션:**
| API 엔드포인트 | 메서드 | 패턴 |
|--------------|--------|------|
| `/api/time-management/time-slots` | PUT | Upsert ✅ |
| `/api/time-management/fixed-schedule-settings` | PUT | Upsert ✅ |
| `/api/time-management/net-study-times` | PUT | Upsert ✅ |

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

3. **Auto-save 방식으로 자동 저장**
   - 입력 후 1초 뒤 자동 서버 전송
   - 불완전한 데이터도 저장 가능
   - 저장 버튼 없음 (완료 버튼만 존재)

4. **입력값 검증은 완료 버튼 클릭 시에만 실행**
   - onChange, onBlur 등에서 검증 금지
   - 페이지 진입 시 검증 금지
   - 사용자가 편집 중일 때 방해하지 않음

5. **완료 버튼은 검증 → 완료 처리 순서**
   - 클라이언트 검증 먼저 실행
   - 데이터는 이미 자동 저장되어 있음
   - 검증 통과 후 섹션 상태만 변경

### UI 피드백 규칙

6. **Auto-save 상태 표시 필수**
   - `AutoSaveIndicator` 컴포넌트 사용
   - "저장 중..." → "모두 저장됨" 자동 전환
   - 2초 후 자동으로 사라짐

7. **검증 실패 시 ValidationModal 사용**
   - Toast가 아닌 Modal로 상세 에러 표시
   - 항목별 에러 메시지 그룹화
   - 사용자가 확인 버튼 클릭할 때까지 표시

### 아키텍처 규칙

8. **useAutoSave 훅 사용 (학습 현황 섹션)**
   - Auto-save 방식 섹션에서 사용
   - Debounced auto-save (1초 간격)
   - 제공되는 메서드: addItem, updateItem, deleteItem, saveNow, checkSaveStatus

9. **useBatchDataHandler 훅 사용 (기존 섹션)**
   - 아직 Auto-save로 전환되지 않은 섹션에서 사용
   - 점진적으로 useAutoSave로 마이그레이션 예정

10. **Zod 스키마는 프론트/백엔드 공유**
    - `src/lib/validations`에 정의
    - API 라우트에서 동일한 스키마 사용
    - 검증 로직 중복 작성 금지

11. **클라이언트에서 UUID 생성** ⭐ 중요
    - 임시 ID(`temp-`)를 절대 사용하지 않음
    - `uuid` 패키지의 `uuidv4()` 사용
    - Auto-save 후 reload 불필요 (서버 요청 50% 감소)
    - 관계 참조 즉시 가능 (실제 UUID이므로)

---

## 🎨 UI 최적화 패턴

### Placeholder 색상 변경

#### 문제
기본 placeholder가 검정색으로 표시되어 입력된 값과 구분이 어려움

#### 해결 방법

**1. Select 컴포넌트 (Radix UI 사용)**

```tsx
// SubjectSelect 예시
<SelectTrigger className={`
  justify-center
  text-center
  text-sm text-gray-800                    // 값이 있을 때: 검정색, 정상 크기
  data-[placeholder]:text-xs               // placeholder일 때: 작은 크기
  data-[placeholder]:text-gray-500         // placeholder일 때: 회색
  ${className}
`}>
  <SelectValue placeholder={placeholder} />
</SelectTrigger>
```

**핵심**: Radix UI의 `data-[placeholder]` 속성 타겟팅
- placeholder 상태일 때만 회색 + 작은 크기
- 값이 선택되면 자동으로 검정색 + 정상 크기

**2. Input 컴포넌트**

```tsx
<Input
  className={`
    text-center
    placeholder:text-gray-500    // placeholder 색상
    placeholder:text-sm          // placeholder 크기
    ${className}
  `}
/>
```

**핵심**: Tailwind의 `placeholder:` modifier 사용

---

### Debounced Input (입력 렉 방지)

#### 문제
onChange로 부모 상태를 즉시 업데이트하면 auto-save가 매번 트리거되어 입력이 느려짐

#### 해결 방법: Debounced Input 패턴

**핵심 원리**:
1. **로컬 state**: 입력을 즉시 화면에 반영 (렉 없음)
2. **useRef 타이머**: 메모리 효율적으로 debounce 관리
3. **2초 debounce**: 타이핑 멈춘 후 2초 뒤 부모에 전달

```tsx
// src/components/ui/debounced-input.tsx
export function DebouncedInput({ value, onChange, debounceMs = 2000 }) {
  const [localValue, setLocalValue] = React.useState(value);  // 로컬 state
  const debounceTimerRef = React.useRef<NodeJS.Timeout | null>(null);  // useRef

  // 외부 value 변경 시 로컬 동기화
  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    setLocalValue(newValue);  // 즉시 화면 업데이트 (렉 없음)

    // 기존 타이머 취소
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // 2초 후 부모에 전달 → auto-save
    debounceTimerRef.current = setTimeout(() => {
      onChange(newValue);
    }, debounceMs);
  };

  // cleanup
  React.useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return (
    <Input
      value={localValue}
      onChange={handleChange}
      className="focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
    />
  );
}
```

**동작 흐름**:
```
사용자 타이핑
  ↓
[로컬 state 즉시 업데이트] ← 화면에 즉시 반영 (빠름!)
  ↓
[타이머 시작/리셋]
  ↓
2초 대기...
  ↓
[부모에 값 전달]
  ↓
[auto-save 실행]
```

**적용 위치**:
- `SubjectSelect` (직접입력 모드): 2초 debounce
- `StudyStatusTable` (교재명, 출판사, 목적): `DebouncedInput`, `DebouncedTextarea` 사용

**추가 개선**: Focus Border 제거
```tsx
className="
  focus-visible:outline-none
  focus-visible:ring-0
  focus-visible:ring-offset-0
"
```

**⚠️ 중요**: DateRangePicker는 debounce를 적용하지 않습니다. 날짜 선택 시 즉시 onChange가 호출되어야 UI가 즉각 업데이트됩니다.

---

### 날짜 처리 표준화 (문자열 기반)

**모든 날짜 필드는 `YYYY-MM-DD` 문자열 형식으로 통일합니다.** Date 객체를 사용하지 않습니다.

#### 문제 (Date 객체 사용 시)

```typescript
// ❌ 문제가 있는 방식
interface OtherPlan {
  expectedPeriodStartDate: Date | null;  // Date 객체
  expectedPeriodEndDate: Date | null;
}

// 클라이언트에서 서버로 전송 시
const date = new Date('2024-12-25');  // 로컬 타임존
JSON.stringify({ date });  // "2024-12-24T15:00:00.000Z" (UTC로 변환, 9시간 빼짐)

// 서버에서 클라이언트로 전송 시
const data = await response.json();
new Date(data.expectedPeriodStartDate);  // 타임존 변환 발생

문제점:
❌ 타임존 변환으로 날짜가 하루 바뀔 수 있음
❌ Date 객체 변환 오버헤드
❌ 서버 ↔ 클라이언트 간 변환 로직 중복
❌ formatDateFromLocal 같은 헬퍼 함수 필요
```

#### 해결 방법 (문자열 기반)

```typescript
// ✅ 올바른 방식
interface OtherPlan {
  expectedPeriodStartDate: string | null;  // YYYY-MM-DD 문자열
  expectedPeriodEndDate: string | null;
}

// 클라이언트에서 서버로 전송 시
const dateString = '2024-12-25';  // YYYY-MM-DD 문자열
JSON.stringify({ dateString });  // "2024-12-25" (변환 없음)

// 서버에서 클라이언트로 전송 시
const data = await response.json();
data.expectedPeriodStartDate;  // "2024-12-25" (변환 없음)

장점:
✅ 타임존 안전 (한국 시간 보장)
✅ Date 변환 불필요 (성능 향상)
✅ 서버 ↔ 클라이언트 간 변환 로직 제거
✅ 문자열 비교 가능 ('2024-01-01' < '2024-12-31' → true)
✅ 간단하고 명확한 코드
```

#### DateRangePicker 사용 (표준 패턴)

**1. Props 타입 정의**

```typescript
interface DateRangePickerProps {
  // 문자열 또는 Date 객체 모두 허용 (유연성)
  startDate?: Date | string | null;
  endDate?: Date | string | null;

  // 반환값은 항상 문자열 (YYYY-MM-DD)
  onDateChange?: (startDate: string | null, endDate: string | null) => void;
}
```

**2. 컴포넌트 사용**

```tsx
import DateRangePicker from '@/components/ui/date-range-picker';

<DateRangePicker
  startDate={plan.expectedPeriodStartDate}  // string | null
  endDate={plan.expectedPeriodEndDate}      // string | null
  onDateChange={(start, end) => {
    // start, end는 YYYY-MM-DD 문자열 또는 null
    onUpdate(plan.id, {
      expectedPeriodStartDate: start,  // string | null
      expectedPeriodEndDate: end       // string | null
    });
  }}
  placeholder="예상 시기 선택"
/>
```

#### 데이터 타입 정의

**클라이언트 타입:**

```typescript
// src/components/project-planning/OtherPlanTable.tsx
interface OtherPlan {
  id: string;
  planContent: string;
  expectedPeriodStartDate: string | null;  // YYYY-MM-DD
  expectedPeriodEndDate: string | null;    // YYYY-MM-DD
  confirmed: boolean;
}

// src/lib/api/learning-roadmap.ts
export interface RoadmapOtherPlan {
  id: string;
  planContent: string;
  expectedPeriodStartDate: string | null;  // YYYY-MM-DD
  expectedPeriodEndDate: string | null;    // YYYY-MM-DD
  // ...
}
```

#### API 레이어 처리

**1. getAll (서버 → 클라이언트)**

```typescript
// ❌ 과거 방식 (Date 변환)
async getAll(sessionId: string): Promise<OtherPlan[]> {
  const data = await response.json();
  return data.map(item => ({
    ...item,
    expectedPeriodStartDate: item.expectedPeriodStartDate
      ? new Date(item.expectedPeriodStartDate)
      : null,
    expectedPeriodEndDate: item.expectedPeriodEndDate
      ? new Date(item.expectedPeriodEndDate)
      : null
  }));
}

// ✅ 현재 방식 (문자열 그대로)
async getAll(sessionId: string): Promise<OtherPlan[]> {
  const data = await response.json();
  return data;  // 날짜는 이미 YYYY-MM-DD 문자열
}
```

**2. saveAll (클라이언트 → 서버)**

```typescript
// ❌ 과거 방식 (Date 변환)
async saveAll(sessionId: string, data: OtherPlan[]): Promise<void> {
  const serializedData = data.map(item => ({
    ...item,
    expectedPeriodStartDate: item.expectedPeriodStartDate
      ? formatDateFromLocal(item.expectedPeriodStartDate)
      : null,
    expectedPeriodEndDate: item.expectedPeriodEndDate
      ? formatDateFromLocal(item.expectedPeriodEndDate)
      : null
  }));
  await fetch('/api/...', { body: JSON.stringify(serializedData) });
}

// ✅ 현재 방식 (문자열 그대로)
async saveAll(sessionId: string, data: OtherPlan[]): Promise<void> {
  const serializedData = data.map(item => ({
    ...item,
    expectedPeriodStartDate: item.expectedPeriodStartDate || null,
    expectedPeriodEndDate: item.expectedPeriodEndDate || null
  }));
  await fetch('/api/...', { body: JSON.stringify(serializedData) });
}
```

**3. 검증 로직 (날짜 비교)**

```typescript
// ❌ 과거 방식 (Date 변환)
function validateOtherPlans(items: OtherPlan[]): ValidationResult {
  items.forEach((item, index) => {
    if (item.expectedPeriodStartDate && item.expectedPeriodEndDate) {
      const startDate = new Date(item.expectedPeriodStartDate);
      const endDate = new Date(item.expectedPeriodEndDate);
      if (startDate > endDate) {
        missingItems.push(`${index + 1}번째 계획: 시작일이 종료일보다 늦습니다`);
      }
    }
  });
}

// ✅ 현재 방식 (문자열 비교)
function validateOtherPlans(items: OtherPlan[]): ValidationResult {
  items.forEach((item, index) => {
    // YYYY-MM-DD 형식은 사전순 비교 가능
    if (item.expectedPeriodStartDate && item.expectedPeriodEndDate) {
      if (item.expectedPeriodStartDate > item.expectedPeriodEndDate) {
        missingItems.push(`${index + 1}번째 계획: 시작일이 종료일보다 늦습니다`);
      }
    }
  });
}
```

**💡 핵심**: YYYY-MM-DD 형식은 사전순(lexicographic) 비교가 날짜 순서와 일치합니다.
- `'2024-01-01' < '2024-12-31'` → `true`
- `'2024-12-25' > '2024-01-01'` → `true`

#### UI 표시 로직

```typescript
// ❌ 과거 방식 (Date 변환)
<span>
  {plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
    ? `${new Date(plan.expectedPeriodStartDate).toLocaleDateString('ko-KR')} ~
       ${new Date(plan.expectedPeriodEndDate).toLocaleDateString('ko-KR')}`
    : '-'
  }
</span>

// ✅ 현재 방식 (문자열 처리)
<span>
  {plan.expectedPeriodStartDate && plan.expectedPeriodEndDate
    ? `${plan.expectedPeriodStartDate.replace(/-/g, '.')} ~
       ${plan.expectedPeriodEndDate.replace(/-/g, '.')}`
    : '-'
  }
</span>
// "2024-12-25" → "2024.12.25"
```

#### 적용 위치

**✅ 완료된 파일:**
- `src/components/ui/date-range-picker.tsx` - Props 타입 확장
- `src/components/project-planning/OtherPlanTable.tsx` - 타입 및 표시 로직
- `src/lib/api/project-planning.ts` - getAll, saveAll, validate
- `src/lib/api/learning-roadmap.ts` - getAll, validate
- `src/components/time-management/sections/EmbeddedLearningRoadmap.tsx` - 표시 로직
- `src/components/time-management/sections/FixedScheduleSection.tsx` - onChange 핸들러

**⚠️ 주의사항:**

1. **자기관찰 섹션**: 이미 문자열 기반으로 구현되어 있음 (표준)
2. **고정 시간표**: DatePicker를 사용하며 문자열로 통일됨
3. **새로운 날짜 필드 추가 시**: 반드시 `string | null` 타입 사용

#### 체크리스트

새로운 날짜 필드를 추가할 때 다음을 확인하세요:

- [ ] 타입 정의: `string | null` (❌ `Date | null`)
- [ ] DateRangePicker 사용: `onDateChange` 콜백 사용
- [ ] getAll: 문자열 그대로 반환 (❌ `new Date()` 변환)
- [ ] saveAll: 문자열 그대로 전송 (❌ `formatDateFromLocal()`)
- [ ] 검증: 문자열 비교 사용 (❌ `new Date()` 변환)
- [ ] 표시: `.replace(/-/g, '.')` 사용 (❌ `toLocaleDateString()`)

---

### 세션 기간 강조 기능 (날짜 컴포넌트)

모든 날짜 선택 컴포넌트는 세션 기간을 **노란색 배경**으로 강조 표시할 수 있습니다.

#### 지원 컴포넌트

**1. DatePicker** - 단일 날짜 선택
**2. DateRangePicker** - 기간 선택 (시작일~종료일)
**3. MultiDateSelector** - 여러 날짜 선택

#### 공통 Props

모든 날짜 컴포넌트는 동일한 인터페이스를 사용합니다:

```tsx
interface DateComponentProps {
  // ... 기존 props
  highlightStartDate?: Date | null;  // 세션 시작일
  highlightEndDate?: Date | null;    // 세션 종료일
}
```

#### 사용 예시

**1. DatePicker (단일 날짜 선택)**

```tsx
import DatePicker from '@/components/ui/date-picker';

<DatePicker
  value={selectedDate}
  onChange={handleDateChange}
  placeholder="날짜 선택"
  // 세션 기간 강조
  highlightStartDate={sessionData?.startDate ? new Date(sessionData.startDate) : null}
  highlightEndDate={sessionData?.endDate ? new Date(sessionData.endDate) : null}
/>
```

**2. DateRangePicker (기간 선택)**

```tsx
import DateRangePicker from '@/components/ui/date-range-picker';

<DateRangePicker
  startDate={startDate}
  endDate={endDate}
  onDateChange={(start, end) => {
    setStartDate(start);
    setEndDate(end);
  }}
  placeholder="기간 선택"
  // 세션 기간 강조
  highlightStartDate={sessionData?.startDate ? new Date(sessionData.startDate) : null}
  highlightEndDate={sessionData?.endDate ? new Date(sessionData.endDate) : null}
/>
```

**3. MultiDateSelector (여러 날짜 선택)**

```tsx
import { MultiDateSelector } from '@/components/ui/multi-date-selector';

<MultiDateSelector
  selectedDates={selectedDates}
  onDatesChange={setSelectedDates}
  placeholder="날짜 선택"
  // 세션 기간 강조
  highlightStartDate={sessionData?.startDate ? new Date(sessionData.startDate) : null}
  highlightEndDate={sessionData?.endDate ? new Date(sessionData.endDate) : null}
/>
```

#### 스타일 사양

모든 날짜 컴포넌트는 동일한 스타일을 사용합니다:

```css
/* 세션 기간 내 날짜 */
.sessionPeriod {
  background-color: #fefce8;  /* bg-yellow-50 */
}

.sessionPeriod:hover {
  background-color: #fef9c3;  /* hover:bg-yellow-100 */
}
```

**특징**:
- **배경색**: 연한 노란색 (`bg-yellow-50`)
- **Hover**: 약간 진한 노란색 (`hover:bg-yellow-100`)
- **Border**: 없음 (깔끔한 느낌)

#### 적용 위치

세션 기간 강조는 다음과 같은 곳에서 사용합니다:

**필수 적용**:
- ✅ 프로젝트 계획 수립 > 그 밖의 계획 > 예상 시기 (DateRangePicker)
- ✅ 고정 시간표 설정 > 시작일/종료일 (DatePicker)
- ✅ 학습 로드맵 > 학습 날짜 (MultiDateSelector)

**선택적 적용**:
- 세션 기간 내에서 날짜를 선택해야 하는 모든 곳
- 사용자에게 세션 기간을 시각적으로 안내하는 것이 도움이 되는 곳

#### 구현 원리

1. **날짜 배열 생성**: 시작일~종료일 사이의 모든 날짜를 생성
2. **시간 정규화**: `setHours(0, 0, 0, 0)`로 시간 정보 제거
3. **Calendar modifier**: react-day-picker의 `modifiers` 기능 사용
4. **스타일 적용**: `modifiersClassNames`로 커스텀 스타일 적용

```tsx
// 내부 구현 (참고용)
const sessionPeriodDates = React.useMemo(() => {
  if (!highlightStartDate || !highlightEndDate) return [];

  const dates: Date[] = [];
  const start = new Date(highlightStartDate);
  const end = new Date(highlightEndDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  // 시작일부터 종료일까지 모든 날짜 생성
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    dates.push(new Date(d));
  }

  return dates;
}, [highlightStartDate, highlightEndDate]);

<Calendar
  modifiers={{
    sessionPeriod: sessionPeriodDates
  }}
  modifiersClassNames={{
    sessionPeriod: 'bg-yellow-50 hover:bg-yellow-100'
  }}
/>
```

#### 주의사항

**1. Props 형식**
- ✅ `Date | null` 형식 사용
- ❌ `string` 형식 사용 금지
- 변환 필요 시: `new Date(sessionData.startDate)`

**2. Null 처리**
- sessionData가 없을 때 `null` 전달
- props를 전달하지 않으면 강조 없이 일반 달력으로 작동

**3. 시간 정보**
- 날짜 비교 시 시간 정보는 무시됨
- `Date` 객체는 자동으로 시간이 정규화됨 (00:00:00)

**4. 성능**
- 날짜 배열은 `useMemo`로 캐싱되어 효율적
- 세션 기간이 변경되지 않으면 재계산하지 않음

#### 통일된 UX

모든 날짜 컴포넌트에서 세션 기간 강조를 통일함으로써:
- ✅ 사용자에게 일관된 시각적 가이드 제공
- ✅ 세션 기간 내에서 계획을 수립하도록 유도
- ✅ 직관적이고 명확한 UI/UX
- ✅ 코드 일관성 및 유지보수성 향상

---

## 📚 참고 자료

- [shadcn/ui 문서](https://ui.shadcn.com/)
- [Zod 문서](https://zod.dev/)
- [Next.js 14 문서](https://nextjs.org/docs)
- [Prisma 문서](https://www.prisma.io/docs)

---

**작성일**: 2025-10-17
**최종 수정일**: 2025-11-11 (v12 - 모든 날짜 컴포넌트에 세션 기간 강조 기능 추가)
