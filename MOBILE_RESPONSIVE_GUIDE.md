# 모바일 반응형 디자인 가이드

이 문서는 "1. 개인 학습자의 공부 현황" 섹션의 모바일 반응형 디자인을 다른 섹션에 적용하는 방법을 설명합니다.

## 📋 목차

1. [데스크탑 테이블 수정](#1-데스크탑-테이블-수정)
2. [데스크탑 폰트 크기 통일](#2-데스크탑-폰트-크기-통일)
3. [모바일 헤더 레이아웃](#3-모바일-헤더-레이아웃)
4. [모바일 버튼 스타일](#4-모바일-버튼-스타일)
5. [모바일 카드 뷰 폼 컴포넌트](#5-모바일-카드-뷰-폼-컴포넌트)
6. [Card 간격 조정](#6-card-간격-조정)
7. [적용 체크리스트](#7-적용-체크리스트)

---

## 1. 데스크탑 테이블 수정

### 문제
테이블 마지막 행의 `border-b`가 테이블 컨테이너의 하단 border와 겹쳐서 두껍게 보임

### 해결 방법

**테이블 행에 `last:border-b-0` 추가:**

```tsx
// ❌ Before
<tr className="hover:bg-primary-50/30 border-b border-gray-300">

// ✅ After
<tr className="hover:bg-primary-50/30 border-b border-gray-300 last:border-b-0">
```

**적용 위치:**
- 모든 테이블의 데이터 행 (`<tr>`)

---

## 2. 데스크탑 폰트 크기 통일

### 문제
- 화면 크기가 작을 때 테이블 컬럼이 많으면 가독성이 떨어짐
- 일부 테이블은 `text-sm` 고정, 일부는 반응형 폰트 사용으로 일관성 부족

### 해결 방법

**반응형 폰트 크기 적용:**

```tsx
// ❌ Before (고정 크기)
<span className="text-sm text-gray-800">내용</span>

// ✅ After (반응형)
<span className="text-[11px] min-[1325px]:text-sm text-gray-800">내용</span>
```

**폰트 크기 기준:**
- **1325px 미만**: `11px` (작은 화면)
- **1325px 이상**: `14px` (큰 화면)

### 적용 대상

**1. View Mode (읽기 모드)**

```tsx
// 일반 텍스트
<span className="text-[11px] min-[1325px]:text-sm text-gray-800">
  {item.subject}
</span>

// 굵은 텍스트
<span className="text-[11px] min-[1325px]:text-sm text-gray-800 font-medium">
  {item.subject}
</span>
```

**2. Edit Mode (편집 모드)**

```tsx
// Input
<DebouncedInput
  value={value}
  onChange={onChange}
  className="w-full text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
/>

// Select
<SelectTrigger className="text-[11px] min-[1325px]:text-sm data-[placeholder]:text-gray-500 data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm">
  <SelectValue placeholder="선택" />
</SelectTrigger>

// SubjectSelect
<SubjectSelect
  value={value}
  onChange={onChange}
  className="w-full text-[11px] min-[1325px]:text-sm"
/>
```

**3. ProjectBasicInfoForm (데스크탑 그리드)**

```tsx
// Input (Edit Mode)
<DebouncedInput
  className="text-[11px] min-[1325px]:text-sm placeholder:text-gray-500 placeholder:text-[11px] min-[1325px]:placeholder:text-sm"
/>

// View Mode
<div className="p-3 bg-gray-50 rounded-md border text-[11px] min-[1325px]:text-sm text-gray-800">
  {value || '입력되지 않았습니다.'}
</div>
```

---

## 3. 모바일 헤더 레이아웃

### 문제
- 모바일에서 타이틀과 "저장됨"이 개행됨
- 타이틀, "저장됨", 버튼이 가로로 배치되어 겹침

### 해결 방법

**Card 헤더 레이아웃:**

```tsx
// ✅ 표준 레이아웃 (타이틀 + 버튼 1개)
<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
  {/* 타이틀 + 저장됨 */}
  <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
    <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
      과목별 학습 현황
    </CardTitle>
    <AutoSaveIndicator isSaving={isSaving} />
  </div>

  {/* 버튼 영역 */}
  {isEditMode && (
    <Button
      onClick={handleAdd}
      className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
      size="sm"
    >
      <Plus className="h-4 w-4" />
      <span className="text-sm">과목 추가</span>
    </Button>
  )}
</div>
```

**버튼이 2개 이상인 경우:**

```tsx
<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
  {/* 타이틀 + 저장됨 */}
  <div className="flex items-center gap-2 flex-wrap w-full md:w-auto">
    <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
      과목별 학습 현황
    </CardTitle>
    <AutoSaveIndicator isSaving={isSaving} />
  </div>

  {/* 버튼 그룹 */}
  {isEditMode && (
    <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
      <Button
        variant="outline"
        onClick={handleImport}
        className="flex items-center gap-1.5 w-full md:w-auto bg-white hover:bg-gray-50 justify-start md:justify-center"
        size="sm"
      >
        <Download className="h-4 w-4" />
        <span className="text-sm">세션 불러오기</span>
      </Button>
      <Button
        onClick={handleAdd}
        className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
        size="sm"
      >
        <Plus className="h-4 w-4" />
        <span className="text-sm">과목 추가</span>
      </Button>
    </div>
  )}
</div>
```

**특별한 레이아웃 (프로젝트 기본 정보):**

```tsx
// 타이틀과 설명 텍스트가 있는 경우
<div className="flex flex-col gap-1">
  <div className="flex items-center gap-2 flex-wrap">
    <CardTitle className="text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap">
      프로젝트 기본 정보
    </CardTitle>
    <AutoSaveIndicator isSaving={isSaving} />
  </div>
  <p className="text-sm text-gray-500">프로젝트의 핵심 정보를 설정합니다</p>
</div>
```

**주요 클래스 설명:**

| 클래스 | 용도 |
|--------|------|
| `flex flex-col md:flex-row` | 모바일: 세로, 데스크탑: 가로 |
| `md:items-center md:justify-between` | 데스크탑에서 양끝 정렬 |
| `gap-3` | 타이틀과 버튼 사이 간격 |
| `w-full md:w-auto` | 모바일: 전체 너비, 데스크탑: 자동 |
| `whitespace-nowrap` | 타이틀이 줄바꿈되지 않도록 |
| `m-0` | CardTitle 기본 margin 제거 |

---

## 4. 모바일 버튼 스타일

### 문제
- 모바일에서 버튼이 가운데 정렬되어 있음
- 버튼 너비가 자동으로 잡혀 일관성 부족

### 해결 방법

**모든 버튼에 적용:**

```tsx
<Button
  className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
  size="sm"
>
  <Icon className="h-4 w-4" />
  <span className="text-sm">버튼 텍스트</span>
</Button>
```

**주요 클래스:**

| 클래스 | 효과 |
|--------|------|
| `w-full md:w-auto` | 모바일: 전체 너비, 데스크탑: 자동 너비 |
| `justify-start md:justify-center` | 모바일: 왼쪽 정렬, 데스크탑: 가운데 정렬 |
| `gap-1.5` | 아이콘과 텍스트 사이 간격 |
| `size="sm"` | 작은 크기 버튼 |

**아이콘 크기:**
- `h-4 w-4` (16px) - 표준 크기
- `<span className="text-sm">` - 텍스트는 14px

**예시:**

```tsx
// Primary 버튼
<Button
  onClick={handleAdd}
  className="flex items-center gap-1.5 w-full md:w-auto justify-start md:justify-center"
  size="sm"
>
  <Plus className="h-4 w-4" />
  <span className="text-sm">추가</span>
</Button>

// Outline 버튼
<Button
  variant="outline"
  onClick={handleReset}
  className="flex items-center gap-1.5 w-full md:w-auto bg-white hover:bg-gray-50 justify-start md:justify-center"
  size="sm"
>
  <RotateCw className="h-4 w-4" />
  <span className="text-sm">전체 초기화</span>
</Button>

// Secondary (삭제) 버튼
<Button
  onClick={handleDelete}
  className="flex items-center gap-1.5 w-full md:w-auto bg-secondary-600 hover:bg-secondary-700 justify-start md:justify-center"
  size="sm"
>
  <Trash2 className="h-4 w-4" />
  <span className="text-sm">삭제</span>
</Button>
```

---

## 5. 모바일 카드 뷰 폼 컴포넌트

### 문제
- Select가 전체 너비를 차지하지 않음
- Input이 가운데 정렬되어 있음
- Checkbox(확인)가 가운데 정렬되어 있음

### 해결 방법

**1. Select 컴포넌트**

```tsx
{isEditMode ? (
  <Select
    value={value}
    onValueChange={onChange}
  >
    <SelectTrigger className="w-full text-sm text-left justify-start data-[placeholder]:text-gray-500 focus-visible:ring-0">
      <SelectValue placeholder="선택" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="option1">옵션 1</SelectItem>
      <SelectItem value="option2">옵션 2</SelectItem>
    </SelectContent>
  </Select>
) : (
  <div className="text-sm text-gray-900 font-medium">
    {value || '-'}
  </div>
)}
```

**2. SubjectSelect 컴포넌트**

```tsx
{isEditMode ? (
  <SubjectSelect
    value={value}
    onChange={onChange}
    className="w-full text-sm text-left justify-start"
    placeholder="과목"
  />
) : (
  <div className="text-sm text-gray-900 font-medium">
    {value || '-'}
  </div>
)}
```

**3. DebouncedInput 컴포넌트**

```tsx
{isEditMode ? (
  <DebouncedInput
    value={value}
    onChange={onChange}
    placeholder="입력하세요"
    className="text-sm text-left placeholder:text-gray-500 focus-visible:ring-0"
  />
) : (
  <div className="text-sm text-gray-900 font-medium">
    {value || '-'}
  </div>
)}
```

**4. Checkbox (확인) 컴포넌트**

```tsx
<Label className="text-xs font-semibold text-gray-600 mb-1.5 block">확인</Label>
<div className="flex items-center justify-start">
  {isEditMode ? (
    <Checkbox
      checked={confirmed}
      onCheckedChange={onChange}
      className="w-5 h-5"
    />
  ) : (
    confirmed ? (
      <CheckCircle className="w-5 h-5 text-green-500" />
    ) : (
      <div className="w-5 h-5 border-2 border-gray-300 rounded" />
    )
  )}
</div>
```

**5. 삭제 버튼 (모바일 카드)**

```tsx
{isEditMode && (
  <div className="pt-1.5 sm:pt-2 border-t border-gray-300">
    <Button
      onClick={handleDelete}
      size="sm"
      className="bg-secondary-600 hover:bg-secondary-700 w-full"
    >
      <Trash2 className="h-4 w-4 mr-2" />
      삭제
    </Button>
  </div>
)}
```

### 모바일 카드 뷰 전체 구조

```tsx
<div className="block lg:hidden space-y-3 sm:space-y-4">
  {data.length === 0 ? (
    <div className="text-center py-8 text-gray-500">
      {isEditMode ? '추가 버튼을 클릭하여 항목을 추가하세요.' : '등록된 항목이 없습니다.'}
    </div>
  ) : (
    data.map((item) => (
      <div key={item.id} className="rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm">
        {/* 필드 1 */}
        <div>
          <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
            필드명 <span className="text-yellow-400">*</span>
          </Label>
          {/* Select, Input, 등 */}
        </div>

        {/* 필드 2 */}
        <div>
          <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">
            필드명 <span className="text-yellow-400">*</span>
          </Label>
          {/* Select, Input, 등 */}
        </div>

        {/* 확인 */}
        <div>
          <Label className="text-xs font-semibold text-gray-600 mb-1.5 block">확인</Label>
          <div className="flex items-center justify-start">
            {/* Checkbox */}
          </div>
        </div>

        {/* 삭제 버튼 */}
        {isEditMode && (
          <div className="pt-1.5 sm:pt-2 border-t border-gray-300">
            <Button
              onClick={() => handleDelete(item.id)}
              size="sm"
              className="bg-secondary-600 hover:bg-secondary-700 w-full"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              삭제
            </Button>
          </div>
        )}
      </div>
    ))
  )}
</div>
```

**주요 클래스 설명:**

| 클래스 | 용도 |
|--------|------|
| `block lg:hidden` | 모바일에서만 표시 |
| `space-y-3 sm:space-y-4` | 카드 사이 간격 |
| `rounded-lg p-3 sm:p-4` | 카드 테두리와 패딩 |
| `space-y-2 sm:space-y-3` | 필드 사이 간격 |
| `bg-white shadow-sm` | 카드 배경과 그림자 |
| `text-xs font-semibold text-gray-600` | Label 스타일 |
| `mb-1.5 block` | Label 하단 여백 |
| `text-sm text-gray-900 font-medium` | 값 표시 스타일 (View Mode) |
| `w-full text-sm text-left` | 입력 컴포넌트 스타일 (Edit Mode) |
| `justify-start` | 왼쪽 정렬 (Checkbox 등) |

---

## 6. Card 간격 조정

### 문제
- CardHeader와 CardContent 사이 간격이 너무 큼
- 타이틀과 컨텐츠 사이가 멀어 보임

### 해결 방법

**Card에 `gap-1` 클래스 추가:**

```tsx
// ❌ Before
<Card>
  <CardHeader>
    {/* 헤더 내용 */}
  </CardHeader>
  <CardContent>
    {/* 컨텐츠 */}
  </CardContent>
</Card>

// ✅ After
<Card className="gap-1">
  <CardHeader>
    {/* 헤더 내용 */}
  </CardHeader>
  <CardContent>
    {/* 컨텐츠 */}
  </CardContent>
</Card>
```

**타이틀과 설명 사이 간격:**

```tsx
// 타이틀 + 설명이 있는 경우
<div className="flex flex-col gap-1">
  <div className="flex items-center gap-2 flex-wrap">
    <CardTitle>타이틀</CardTitle>
    <AutoSaveIndicator isSaving={isSaving} />
  </div>
  <p className="text-sm text-gray-500">설명 텍스트</p>
</div>
```

---

## 7. 적용 체크리스트

새로운 섹션에 모바일 반응형 디자인을 적용할 때 아래 체크리스트를 사용하세요.

### ✅ 데스크탑 테이블

- [ ] 테이블 행에 `last:border-b-0` 추가
- [ ] View Mode 텍스트: `text-[11px] min-[1325px]:text-sm`
- [ ] Edit Mode Input: `text-[11px] min-[1325px]:text-sm placeholder:text-[11px] min-[1325px]:placeholder:text-sm`
- [ ] Edit Mode Select: `text-[11px] min-[1325px]:text-sm data-[placeholder]:text-[11px] min-[1325px]:data-[placeholder]:text-sm`

### ✅ Card 헤더

- [ ] Card에 `className="gap-1"` 추가
- [ ] 헤더 레이아웃: `flex flex-col md:flex-row md:items-center md:justify-between gap-3`
- [ ] 타이틀 영역: `flex items-center gap-2 flex-wrap w-full md:w-auto`
- [ ] CardTitle: `text-lg md:text-xl font-semibold text-gray-800 m-0 whitespace-nowrap`
- [ ] AutoSaveIndicator 포함
- [ ] 타이틀+설명이 있으면: `flex flex-col gap-1`

### ✅ 버튼

- [ ] 모든 버튼: `w-full md:w-auto justify-start md:justify-center`
- [ ] 아이콘: `h-4 w-4`
- [ ] 텍스트: `<span className="text-sm">`
- [ ] 간격: `gap-1.5`
- [ ] 버튼 그룹: `flex flex-col md:flex-row gap-2 w-full md:w-auto`

### ✅ 모바일 카드 뷰

- [ ] 컨테이너: `block lg:hidden space-y-3 sm:space-y-4`
- [ ] 카드: `rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm`
- [ ] Label: `text-xs font-semibold text-gray-600 mb-1.5 block`
- [ ] 필수 표시: `<span className="text-yellow-400">*</span>`
- [ ] Select: `w-full text-sm text-left justify-start`
- [ ] SubjectSelect: `w-full text-sm text-left justify-start`
- [ ] Input: `text-sm text-left`
- [ ] View Mode 값: `text-sm text-gray-900 font-medium`
- [ ] Checkbox 컨테이너: `flex items-center justify-start`
- [ ] 삭제 버튼: `pt-1.5 sm:pt-2 border-t border-gray-300`로 구분선 추가

### ✅ 기타

- [ ] 빈 상태 메시지: `text-center py-8 text-gray-500`
- [ ] 데스크탑 테이블: `hidden lg:block`
- [ ] 아이콘 크기 일관성 확인

---

## 📝 참고 파일

이 가이드는 다음 파일을 참고하여 작성되었습니다:

**완료된 파일 (표준):**
- `src/components/time-management/sections/StudyStatusSection.tsx`
- `src/components/time-management/StudyStatusTable.tsx`
- `src/components/time-management/sections/ProjectPlanningSection.tsx`
- `src/components/project-planning/ProjectGoalTable.tsx`
- `src/components/project-planning/StudyPlanTable.tsx`
- `src/components/project-planning/OtherPlanTable.tsx`
- `src/components/project-planning/ProjectBasicInfoForm.tsx`
- `src/components/time-management/sections/SchoolTimetableSection.tsx`

---

## 🎨 디자인 토큰

### 폰트 크기

| 용도 | 클래스 | 크기 |
|------|--------|------|
| CardTitle (모바일) | `text-lg` | 18px |
| CardTitle (데스크탑) | `md:text-xl` | 20px |
| 테이블 셀 (작은 화면) | `text-[11px]` | 11px |
| 테이블 셀 (큰 화면) | `min-[1325px]:text-sm` | 14px |
| 모바일 카드 Label | `text-xs` | 12px |
| 모바일 카드 값/Input | `text-sm` | 14px |
| 버튼 텍스트 | `text-sm` | 14px |
| 설명 텍스트 | `text-sm` | 14px |

### 간격

| 용도 | 클래스 | 크기 |
|------|--------|------|
| Card gap | `gap-1` | 4px |
| 헤더 요소 사이 | `gap-2` | 8px |
| 헤더와 버튼 사이 | `gap-3` | 12px |
| 타이틀과 설명 사이 | `gap-1` | 4px |
| 모바일 카드 사이 | `space-y-3 sm:space-y-4` | 12px/16px |
| 모바일 필드 사이 | `space-y-2 sm:space-y-3` | 8px/12px |
| 버튼 아이콘-텍스트 | `gap-1.5` | 6px |
| 버튼 그룹 버튼 사이 | `gap-2` | 8px |

### 색상

| 용도 | 클래스 |
|------|--------|
| CardTitle | `text-gray-800` |
| 설명 텍스트 | `text-gray-500` |
| 모바일 Label | `text-gray-600` |
| 모바일 값 | `text-gray-900` |
| 필수 표시 | `text-yellow-400` |
| 삭제 버튼 | `bg-secondary-600 hover:bg-secondary-700` |
| Outline 버튼 | `bg-white hover:bg-gray-50` |

---

**작성일**: 2025-11-17
**버전**: 1.0
**기준 섹션**: 1. 개인 학습자의 공부 현황 / 2. 프로젝트 계획 수립
