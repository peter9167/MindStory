# 과목별 학습 현황 테이블 - 반응형 작업 가이드

## 📋 목차

1. [개요](#개요)
2. [컬럼 너비 시스템](#컬럼-너비-시스템)
3. [테이블 컨테이너 설정](#테이블-컨테이너-설정)
4. [커스텀 브레이크포인트](#커스텀-브레이크포인트)
5. [폰트 크기 반응형](#폰트-크기-반응형)
6. [Select 컴포넌트 최적화](#select-컴포넌트-최적화)
7. [삭제 버튼 반응형](#삭제-버튼-반응형)
8. [컴포넌트 내부 스타일 수정](#컴포넌트-내부-스타일-수정)
9. [최종 반응형 동작](#최종-반응형-동작)
10. [핵심 개선사항](#핵심-개선사항)

---

## 개요

과목별 학습 현황 테이블을 완전한 반응형으로 구현하여, 화면 크기에 따라 자연스럽게 축소/확대되고 폰트 크기가 조정되도록 개선한 작업입니다.

**대상 파일**: `src/components/time-management/StudyStatusTable.tsx`

---

## 컬럼 너비 시스템

### 변경 전: 고정 px

```tsx
const COLUMN_WIDTHS = {
  subject: 'w-[90px]',
  textbookName: 'w-[135px]',
  publisher: 'w-[135px]',
  purpose: 'w-auto',
  priority: 'w-[90px]',
  weeklyHours: 'w-[115px]',
  rolePerformance: 'w-[120px]',
  learningPeriod: 'w-[120px]',
  actions: 'w-[55px]',
};
```

**문제점**:
- 화면이 작아지면 테이블이 잘림
- 비율이 유지되지 않음

### 변경 후: 백분율 (비율 유지)

```tsx
const COLUMN_WIDTHS = {
  subject: 'w-[7.2%]',          // 90/1250
  textbookName: 'w-[10.8%]',    // 135/1250
  publisher: 'w-[10.8%]',       // 135/1250
  purpose: 'w-[31.2%]',         // 390/1250
  priority: 'w-[7.2%]',         // 90/1250
  weeklyHours: 'w-[9.2%]',      // 115/1250
  rolePerformance: 'w-[9.6%]',  // 120/1250
  learningPeriod: 'w-[9.6%]',   // 120/1250
  actions: 'w-[4.4%]',          // 55/1250
};
```

**계산 방법**:
```
백분율 = (원래 px 값 / 1250) × 100
예: 90 / 1250 × 100 = 7.2%
```

**효과**:
- ✅ 화면 크기에 따라 비율 유지하며 자연스럽게 축소/확대
- ✅ 반응형 레이아웃 완성

---

## 테이블 컨테이너 설정

```tsx
<div className="hidden min-[1100px]:block">
  <div className="border border-gray-300 rounded-md overflow-hidden max-w-[1325px] w-full mx-auto">
    <Table className="border-collapse w-full table-fixed">
      {/* ... */}
    </Table>
  </div>
</div>
```

**클래스 설명**:
- `max-w-[1325px]`: 최대 너비 1325px로 제한
- `w-full`: 1325px 이하에서는 100% 너비
- `mx-auto`: 화면 중앙 정렬
- `table-fixed`: 컬럼 너비 고정 (백분율 적용)

**동작**:
- 1325px 이상: 테이블 1325px 고정, 중앙 정렬
- 1325px 이하: 테이블이 100% 너비로 비율 유지하며 축소

---

## 커스텀 브레이크포인트

### 브레이크포인트 구조

| 화면 크기 | 뷰 타입 | 테이블 너비 | 폰트 크기 |
|----------|---------|-----------|---------|
| **1325px 이상** | 데스크톱 | 1325px 고정 | 14px |
| **1100px ~ 1325px** | 데스크톱 | 비율 축소 | 11px |
| **1100px 이하** | 모바일 | 카드 뷰 | - |

### 구현 코드

```tsx
// 데스크톱 테이블 뷰 (1100px 이상)
<div className="hidden min-[1100px]:block">
  {/* 테이블 */}
</div>

// 모바일 카드 뷰 (1100px 이하)
<div className="block min-[1100px]:hidden space-y-3 sm:space-y-4">
  {/* 카드 */}
</div>
```

**Tailwind 커스텀 브레이크포인트**:
- `min-[1100px]`: 1100px 이상
- `min-[1325px]`: 1325px 이상

---

## 폰트 크기 반응형

### 1. 헤더 (TableHead)

```tsx
<TableHead className={`text-center ${COLUMN_WIDTHS.subject} px-2 py-3.5 text-white border-r border-gray-300 rounded-tl-md text-[11px] min-[1325px]:text-sm`}>
  과목 <span className="text-yellow-400">*</span>
</TableHead>
```

### 2. 데이터 셀 (View mode)

```tsx
<div className="text-[11px] min-[1325px]:text-sm text-gray-800 font-medium py-4">
  {item.subject || '-'}
</div>
```

### 3. 편집 컴포넌트 (Edit mode)

#### SubjectSelect
```tsx
<SubjectSelect
  value={item.subject}
  onChange={(value) => handleEditChange(item.id, 'subject', value)}
  className="!w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
  placeholder="과목"
/>
```

#### DebouncedInput
```tsx
<DebouncedInput
  value={item.textbookName}
  onChange={(value) => handleEditChange(item.id, 'textbookName', value)}
  className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
  placeholder="교재명"
/>
```

#### Select (우선순위, 학습기간)
```tsx
<SelectTrigger className="w-full text-[11px] min-[1325px]:text-sm data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm !px-2 !gap-1">
  <SelectValue placeholder="순위" />
</SelectTrigger>
```

#### TimePicker
```tsx
<TimePicker
  value={item.weeklyHours}
  onChange={(value) => handleEditChange(item.id, 'weeklyHours', value)}
  minuteStep={5}
  placeholder="시간"
  size="md"
  width="w-full"
  className="text-[11px] min-[1325px]:text-sm"
/>
```

#### RolePerformanceSelect
```tsx
<RolePerformanceSelect
  value={item.rolePerformance || ''}
  onChange={(value) => handleEditChange(item.id, 'rolePerformance', value)}
  className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
  placeholder="역할 수행"
/>
```

### 4. 빈 데이터 메시지

```tsx
<p className="text-[11px] min-[1325px]:text-sm mt-2">
  우상단의 &apos;과목 추가&apos; 버튼을 클릭하여 새로운 과목을 추가해보세요.
</p>
```

### 폰트 크기 정리

| 요소 | 1100-1325px | 1325px+ |
|------|------------|---------|
| 헤더 | 11px | 14px |
| 데이터 셀 (View) | 11px | 14px |
| Input 값 | 11px | 14px |
| Input placeholder | 11px | 14px |
| Select 값 | 11px | 14px |
| Select placeholder | 11px | 14px |

---

## Select 컴포넌트 최적화

### 문제점

기존에는 `justify-center`로 인해 텍스트와 화살표 아이콘 사이 간격이 너무 넓었습니다.

```
[학교선생님              ▼]  ← 간격 넓음
```

### 해결 방법

1. `justify-center` 제거
2. `!px-2 !gap-1` 추가

```tsx
// 변경 전
<SelectTrigger className="justify-center text-center">

// 변경 후
<SelectTrigger className="text-center !px-2 !gap-1">
```

### 적용 컴포넌트

**1. SubjectSelect** (`src/components/ui/subject-select.tsx`)
```tsx
<SelectTrigger className={cn('text-center text-gray-800 data-[placeholder]:text-gray-500 !px-2 !gap-1', className)}>
```

**2. RolePerformanceSelect** (`src/components/ui/role-performance-select.tsx`)
```tsx
<SelectTrigger className={cn('text-center text-gray-800 data-[placeholder]:text-gray-500 !px-2 !gap-1', className)}>
```

**3. 일반 Select** (우선순위, 학습기간)
```tsx
<SelectTrigger className="w-full text-[11px] min-[1325px]:text-sm !px-2 !gap-1">
```

### 효과

```
[학교선생님 ▼]  ← 간격 좁아짐 (4px)
```

---

## 삭제 버튼 반응형

### 버튼 크기 및 아이콘 반응형

```tsx
<Button
  onClick={() => handleDelete(item.id)}
  className="bg-secondary-600 hover:bg-secondary-700 !p-1.5 min-[1325px]:!p-2"
  size="sm"
>
  <Trash2 className="!h-2 min-[1325px]:!h-3 !w-2 min-[1325px]:!w-3" />
</Button>
```

### 크기 정리

| 화면 크기 | 버튼 Padding | 아이콘 크기 | 형태 |
|----------|-------------|-----------|------|
| **1325px+** | 8px (p-2) | 12×12px (h-3 w-3) | 정사각형 |
| **1100-1325px** | 6px (p-1.5) | 8×8px (h-2 w-2) | 정사각형 |

### 핵심 포인트

- `!important` 사용으로 Button의 기본 스타일 오버라이드
- `p-1.5` / `p-2`로 정사각형 버튼 구현
- 아이콘과 버튼 크기를 동일한 비율로 축소

---

## 컴포넌트 내부 스타일 수정

컴포넌트 내부에 고정된 폰트 크기가 있어서 외부에서 전달한 반응형 클래스가 적용되지 않는 문제를 해결했습니다.

### 1. Input 컴포넌트

**파일**: `src/components/ui/input.tsx`

**변경 전**:
```tsx
className={cn(
  "... text-base md:text-sm ...",  // ← 고정 크기
  className
)}
```

**변경 후**:
```tsx
className={cn(
  "... text-center ...",  // ← text-base, md:text-sm 제거
  className
)}
```

### 2. SubjectSelect 컴포넌트

**파일**: `src/components/ui/subject-select.tsx`

**변경 전**:
```tsx
// Input 모드
className={cn('text-center text-sm text-gray-800 placeholder:text-gray-500 placeholder:text-sm ...', className)}

// Select 모드
<SelectTrigger className={cn('justify-center text-center text-sm text-gray-800 data-[placeholder]:text-sm data-[placeholder]:text-gray-500', className)}>
```

**변경 후**:
```tsx
// Input 모드
className={cn('text-center text-gray-800 placeholder:text-gray-500 ...', className)}
// text-sm, placeholder:text-sm 제거

// Select 모드
<SelectTrigger className={cn('text-center text-gray-800 data-[placeholder]:text-gray-500 !px-2 !gap-1', className)}>
// justify-center, text-sm, data-[placeholder]:text-sm 제거
```

### 3. RolePerformanceSelect 컴포넌트

**파일**: `src/components/ui/role-performance-select.tsx`

**변경 전**:
```tsx
// Input 모드
className={`text-center text-sm text-gray-800 placeholder:text-gray-500 placeholder:text-sm ...`}

// Select 모드
<SelectTrigger className={cn('justify-center text-center text-sm text-gray-800 data-[placeholder]:text-sm data-[placeholder]:text-gray-500', className)}>
```

**변경 후**:
```tsx
// Input 모드
className={`text-center text-gray-800 placeholder:text-gray-500 ...`}
// text-sm, placeholder:text-sm 제거

// Select 모드
<SelectTrigger className={cn('text-center text-gray-800 data-[placeholder]:text-gray-500 !px-2 !gap-1', className)}>
// justify-center, text-sm, data-[placeholder]:text-sm 제거
```

### 수정 이유

컴포넌트 내부에 고정된 크기가 있으면, 외부에서 전달한 반응형 클래스(`text-[11px] min-[1325px]:text-sm`)가 우선순위에서 밀려 적용되지 않습니다.

**해결**: 내부 고정 크기를 제거하여 외부 클래스가 제대로 적용되도록 함

---

## 최종 반응형 동작

### 1325px 이상 (큰 화면)

```
┌─────────────────────────────────────────┐
│  테이블: 1325px 고정, 중앙 정렬         │
│  폰트: 14px (헤더, 데이터, 입력, placeholder) │
│  삭제 버튼: 8px padding, 12×12px 아이콘   │
│  Select 간격: 4px (gap-1)                │
└─────────────────────────────────────────┘
```

### 1100px ~ 1325px (중간 화면)

```
┌───────────────────────────────┐
│  테이블: 비율 유지하며 축소    │
│  폰트: 11px (모든 요소)        │
│  삭제 버튼: 6px padding, 8×8px │
│  Select 간격: 4px (gap-1)      │
└───────────────────────────────┘
```

### 1100px 이하 (모바일)

```
┌─────────────┐
│  카드 뷰 1   │
├─────────────┤
│  카드 뷰 2   │
├─────────────┤
│  카드 뷰 3   │
└─────────────┘
```

---

## 핵심 개선사항

### 1. 유연한 레이아웃
- ✅ 고정 px → 백분율로 변경하여 비율 유지
- ✅ 화면 크기에 따라 자연스럽게 축소/확대

### 2. 일관된 폰트 크기
- ✅ 헤더, 데이터, 입력값, placeholder 모두 동일한 반응형 적용
- ✅ 1100px, 1325px 두 단계 브레이크포인트

### 3. 깔끔한 UI
- ✅ Select 컴포넌트 간격 조정 (justify-center 제거, gap-1 추가)
- ✅ 삭제 버튼 정사각형 구현 및 반응형

### 4. 확장성
- ✅ 컴포넌트 내부 고정 스타일 제거로 재사용성 향상
- ✅ 외부에서 반응형 클래스 전달 가능

### 5. 부드러운 전환
- ✅ 1100px, 1325px 두 단계로 자연스러운 크기 변화
- ✅ 모바일 전환 시점 명확 (1100px)

---

## 참고사항

### Tailwind 커스텀 브레이크포인트 사용법

```tsx
// 1100px 이상
className="hidden min-[1100px]:block"

// 1325px 이상
className="text-[11px] min-[1325px]:text-sm"
```

### !important 사용 이유

일부 컴포넌트(Button, Input)에 기본 스타일이 강하게 적용되어 있어, `!` prefix를 사용해 우선순위를 높여야 합니다.

```tsx
className="!p-1.5 min-[1325px]:!p-2"
className="!h-2 min-[1325px]:!h-3"
```

### 백분율 계산 팁

원래 px 값의 합계를 기준으로 백분율 계산:
```
총합 = 90 + 135 + 135 + 390 + 90 + 115 + 120 + 120 + 55 = 1250px
각 컬럼 % = (컬럼 px / 1250) × 100
```

---

**작성일**: 2025-01-16
**최종 수정일**: 2025-01-16
**작성자**: Claude (Anthropic)
