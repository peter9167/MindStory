# MindStory Courseware - 개발 가이드

## 프로젝트 개요

**기술 스택**: Next.js 14, TypeScript, Prisma, PostgreSQL, shadcn/ui, TailwindCSS
**주요 기능**: 학습자를 위한 시간 관리 및 학습 계획 시스템

---

## 디자인 시스템

### 색상
- **Primary (민트 그린)**: `#16a34a` - 추가/생성/긍정적 액션
- **Secondary (레드)**: `#ae2620` - 저장/확인/완료/삭제
- **테이블 헤더**: `bg-[#3d7a5e]` (진한 녹색/틸)
- **테두리**: `border-gray-300`

### 버튼 규칙 (엄격히 준수)

| 용도 | 스타일 | 예시 |
|------|--------|------|
| 추가/생성/진입 | `<Button>` (default) | `<Button>과목 추가</Button>` |
| 저장/확인/완료/삭제 | `bg-secondary-600 hover:bg-secondary-700` | `<Button className="bg-secondary-600 hover:bg-secondary-700">완료</Button>` |
| 취소/닫기 | `variant="outline"` | `<Button variant="outline">취소</Button>` |
| 네비게이션/보조 | `variant="ghost"` | `<Button variant="ghost">...</Button>` |

### 모달/Dialog
- **ValidationModal**: `bg-[#f0fdf7] border-[#dcfce9]`, 제목 `text-secondary-600`
- **AlertDialog**: 확인 버튼 `bg-secondary-600 hover:bg-secondary-700`
- **Dialog**: 흰색 배경, Footer에 취소(outline) + 확인(secondary)

---

### 컴포넌트 표준 스타일

**공통 규칙:**
- 정렬: `text-center`, Select/Button은 `justify-center` 추가
- Placeholder: `placeholder:text-gray-500` (Select는 `data-[placeholder]:text-gray-500`)
- Focus: `focus-visible:ring-0` (포커스 링 제거)
- Border: `border-gray-700`

```tsx
// 기본 패턴
<Input className="border-gray-700 text-center placeholder:text-gray-500 focus-visible:ring-0" />
<SelectTrigger className="border-gray-700 justify-center text-center data-[placeholder]:text-gray-500 focus-visible:ring-0" />
```

---

### 테이블 표준

**데스크톱 테이블:**
- Header: `bg-[#3d7a5e] py-3.5 text-white`, 셀 사이 `border-r border-gray-300`
- Body Cell: `bg-white text-gray-800 py-4`
- Border: `border-gray-300`
- Hover: `hover:bg-primary-50/30`
- **세로 border**: Header만 (표준), Body는 없음 (예외: 학교 시간표는 그리드 형태)

**모바일 카드:**
- 카드 제목: `text-base font-bold text-gray-800 mb-2`
- Label: `text-xs font-semibold text-gray-600 mb-1.5 block`
- 값: `text-sm text-gray-900 font-medium`
- 컨테이너: `rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3 bg-white shadow-sm`
- 버튼: 세로 배치 `flex-col gap-2 w-full`

---

## 코드 컨벤션

- TypeScript 필수, Props 타입 명시, `any` 사용 지양
- 함수형 컴포넌트, `'use client'`는 클라이언트 컴포넌트만
- 파일 구조: `app/`, `components/ui/`, `lib/api/`, `lib/validations/`, `hooks/`, `types/`

---

## 주요 아키텍처

### 1. Auto-save 패턴

**핵심 원칙:**
- 입력 후 1초 debounce로 자동 저장
- 불완전한 데이터도 저장 가능
- 검증은 완료 버튼에서만 실행
- 저장 버튼 없음, `<AutoSaveIndicator>` 사용

```tsx
const handler = useAutoSave({
  sessionId, defaultItem, validate, loadData, saveData, debounceMs: 1000
});
// 메서드: addItem(), updateItem(id, updates), deleteItem(id), saveNow(), checkSaveStatus()
```

### 2. 클라이언트 UUID 생성 (⭐ 중요)

**임시 ID(`temp-`) 절대 사용 금지!** 클라이언트에서 `uuidv4()` 생성

```tsx
import { v4 as uuidv4 } from 'uuid';

export const createDefaultItem = () => ({
  id: uuidv4(),  // 클라이언트 UUID
  // ...
});
```

**장점:**
- 서버 요청 50% 감소 (PUT만, GET 제거)
- Auto-save 후 reload 불필요
- 관계 참조 즉시 가능
- Notion, Trello, Figma와 동일한 업계 표준

### 3. Zod 검증 (프론트/백엔드 공유)

```tsx
// src/lib/validations/*.ts
export const schema = z.object({ id: z.string(), ... });
// API 라우트에서 동일한 스키마 사용
```

### 4. 완료 버튼 검증

**검증 타이밍 (엄격):**
- ✅ **오직 완료 버튼 클릭 시에만 검증**
- ❌ onChange, onBlur, 페이지 진입 시 검증 금지

**동작 흐름:**
1. 완료 버튼 클릭 → 클라이언트 검증
2. 실패 → ValidationModal 표시
3. 성공 → 섹션 상태 'completed'로 변경 (데이터는 이미 저장됨)

**검증 메시지 형식:**
- 단일 항목: `"필드명이 비어있습니다"`
- 배열 항목: `"N번째 항목: 필드명이 비어있습니다"`
- 배열 자체: `"항목명을 추가해주세요"`

```tsx
// ValidationResult
{ hasData: boolean, isValid: boolean, missingItems: string[] }
```

### 5. DB 저장 (Upsert 패턴 필수)

**모든 Auto-save API는 Upsert 패턴 사용** (동시성 안전, 데이터 무결성 보장)

```typescript
await prisma.$transaction(async (tx) => {
  if (validatedData.length > 0) {
    const clientIds = validatedData.map(item => item.id);
    await tx.model.deleteMany({ where: { userId, sessionId, id: { notIn: clientIds } } });
    await Promise.all(validatedData.map(item =>
      tx.model.upsert({
        where: { id: item.id },
        update: { ...item },
        create: { id: item.id, userId, sessionId, ...item }
      })
    ));
  } else {
    await tx.model.deleteMany({ where: { userId, sessionId } });
  }
});
```

---

## 중요 규칙 (엄격히 준수)

**1. 버튼 색상:** 추가/생성(primary), 저장/확인/삭제(secondary), 취소(outline)
**2. console.log 금지:** toast 또는 ValidationModal 사용
**3. Auto-save:** 1초 debounce, 저장 버튼 없음
**4. 검증:** 완료 버튼에서만 (onChange/onBlur 금지)
**5. UUID:** 클라이언트에서 `uuidv4()` 생성, `temp-` 금지
**6. Zod:** 프론트/백엔드 스키마 공유
**7. DB:** Upsert 패턴 사용

---

## UI 최적화 패턴

### 1. Debounced Input (입력 렉 방지)

**문제:** onChange로 즉시 업데이트 시 auto-save가 매번 트리거되어 입력이 느려짐

**해결:** 로컬 state + useRef 타이머로 1초 debounce

```tsx
// DebouncedInput: 로컬 state로 즉시 UI 반영, 1초 후 부모에 전달
<DebouncedInput value={value} onChange={handleChange} debounceMs={1000} />
```

**⚠️ DateRangePicker는 debounce 적용 안 함** (즉시 onChange 필요)

### 2. 날짜 처리 (문자열 기반 필수)

**모든 날짜 필드는 `YYYY-MM-DD` 문자열 형식 사용** (Date 객체 금지)

```typescript
// ✅ 올바른 타입
interface Plan {
  startDate: string | null;  // YYYY-MM-DD
  endDate: string | null;
}

// ✅ 문자열 비교 가능 (YYYY-MM-DD는 사전순 = 날짜순)
if (startDate > endDate) { ... }

// ✅ 표시
date.replace(/-/g, '.')  // "2024-12-25" → "2024.12.25"
```

**장점:** 타임존 안전, Date 변환 불필요, 서버↔클라이언트 변환 로직 제거

### 3. 세션 기간 강조 (날짜 컴포넌트)

**지원:** DatePicker, DateRangePicker, MultiDateSelector

```tsx
<DateRangePicker
  startDate={startDate}
  endDate={endDate}
  highlightStartDate={sessionData?.startDate ? new Date(sessionData.startDate) : null}
  highlightEndDate={sessionData?.endDate ? new Date(sessionData.endDate) : null}
/>
```

**스타일:** 세션 기간 내 날짜는 `bg-yellow-200` (노란색 배경)

**우선순위:** 고정시간표 기간 > 세션 기간

---

**최종 수정일**: 2025-11-17 (v13 - 압축 버전)
