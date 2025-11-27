# 통합 데이터 로딩 패턴 (Unified Data Loading Pattern)

## 개요

여러 `useAutoSave` 훅이 각각 독립적으로 API를 호출할 때 발생하는 **race condition** 및 **데이터 표시 순서 문제**를 해결하기 위해 도입된 패턴입니다.

---

## 문제 상황

### 기존 방식 (병렬 개별 로딩)

```tsx
// 4개의 useAutoSave 훅이 각각 독립적으로 API 호출
const basicInfoHandler = useAutoSave({
  loadData: () => projectBasicInfoApi.getAll(sessionId),
  // ...
});

const goalsHandler = useAutoSave({
  loadData: () => projectGoalsApi.getAll(sessionId),
  // ...
});

const studyPlansHandler = useAutoSave({
  loadData: () => studyPlansApi.getAll(sessionId),
  // ...
});

const otherPlansHandler = useAutoSave({
  loadData: () => otherPlansApi.getAll(sessionId),
  // ...
});
```

### 발생한 문제

1. **Race Condition**: 4개의 API가 병렬로 호출되면서 응답 순서가 보장되지 않음
2. **부분 렌더링**: 먼저 응답이 온 데이터만 표시되고, 나머지는 늦게 표시됨
3. **타이밍 버그**: 특정 데이터가 로드되기 전에 다른 컴포넌트가 그 데이터를 참조하려 할 때 문제 발생
4. **불필요한 네트워크 요청**: 백엔드에서 이미 한 번에 가져올 수 있는 데이터를 여러 번 요청

---

## 해결 방법

### 새로운 방식 (통합 로딩)

1. **백엔드**: 하나의 API에서 관련된 모든 데이터를 한 번에 반환 (이미 구현되어 있음)
2. **프론트엔드**:
   - `useAutoSave`에 `skipInitialLoad` 옵션 추가
   - 통합 로드 함수로 모든 데이터를 한 번에 가져옴
   - `setInitialData()`로 각 핸들러에 데이터 주입

---

## 수정된 파일 및 변경 내용

### 1. `src/hooks/useAutoSave.ts`

#### 추가된 옵션: `skipInitialLoad`

```typescript
interface AutoSaveConfig<T> {
  // ... 기존 옵션들

  // 초기 로드 스킵 여부 (외부에서 데이터를 주입할 때 사용)
  skipInitialLoad?: boolean;
}
```

#### 추가된 함수: `setInitialData()`

```typescript
interface AutoSaveOperations<T> {
  // ... 기존 함수들

  // 초기 데이터 설정 (외부에서 데이터를 주입할 때 사용)
  setInitialData: (items: T[]) => void;
}
```

#### 구현 코드

```typescript
// 초기 데이터 로드 시 skipInitialLoad 체크
useEffect(() => {
  if (config.skipInitialLoad) {
    console.log('[useAutoSave] skipInitialLoad=true, 초기 로드 스킵');
    setIsLoading(false);
    isInitialLoadRef.current = false;
    return;
  }
  loadData();
}, [config.sessionId, config.parentId, config.skipInitialLoad]);

// setInitialData 함수 구현
const setInitialData = useCallback((items: T[]) => {
  console.log('[useAutoSave] setInitialData 호출됨:', { itemCount: items.length });
  isInitialLoadRef.current = true; // 초기 로드로 표시 (저장 방지)
  setData(items);
  setIsLoading(false);
  // 다음 틱에서 초기 로드 플래그 해제 (이후 변경은 저장되도록)
  setTimeout(() => {
    isInitialLoadRef.current = false;
  }, 0);
}, []);
```

---

### 2. `src/lib/api/project-planning.ts`

#### 추가된 타입: `ProjectPlanningData`

```typescript
export interface ProjectPlanningData {
  projectPlanId: string | null;
  basicInfo: ProjectBasicInfo | null;
  projectGoals: ProjectGoal[];
  studyPlans: StudyPlan[];
  otherPlans: OtherPlan[];
}
```

#### 추가된 함수: `loadAllProjectPlanningData()`

```typescript
export const loadAllProjectPlanningData = async (sessionId: string): Promise<ProjectPlanningData> => {
  try {
    const response = await apiRequest<{ success: boolean; data?: any; message?: string }>(
      `/project-plans?sessionId=${sessionId}`
    );

    if (!response.success) {
      throw new Error(response.message || '프로젝트 계획을 불러오는데 실패했습니다.');
    }

    const data = response.data;

    // 데이터가 없으면 빈 상태 반환
    if (!data) {
      return {
        projectPlanId: null,
        basicInfo: null,
        projectGoals: [],
        studyPlans: [],
        otherPlans: []
      };
    }

    // 통합 데이터 반환
    return {
      projectPlanId: data.id,
      basicInfo: {
        id: data.id,
        projectName: data.projectName || '',
        strategy: data.strategy || ''
      },
      projectGoals: (data.projectGoals || []).map((goal: any) => ({
        id: goal.id,
        category: goal.category || null,
        goal: goal.goal || '',
        confirmed: goal.confirmed || false
      })),
      studyPlans: (data.studyPlans || []).map((plan: any) => ({
        id: plan.id,
        subject: plan.subject || '',
        learningContent: plan.learningContent || '',
        targetGoal: plan.targetGoal || '',
        resources: plan.resources || '',
        expectedHours: plan.expectedHours || null,
        confirmed: plan.confirmed || false
      })),
      otherPlans: (data.otherPlans || []).map((plan: any) => ({
        id: plan.id,
        planContent: plan.planContent || '',
        expectedPeriodStartDate: plan.expectedPeriodStartDate
          ? new Date(plan.expectedPeriodStartDate).toISOString().split('T')[0]
          : null,
        expectedPeriodEndDate: plan.expectedPeriodEndDate
          ? new Date(plan.expectedPeriodEndDate).toISOString().split('T')[0]
          : null,
        confirmed: plan.confirmed || false
      }))
    };
  } catch (error) {
    console.error('[loadAllProjectPlanningData] 로드 실패:', error);
    return {
      projectPlanId: null,
      basicInfo: null,
      projectGoals: [],
      studyPlans: [],
      otherPlans: []
    };
  }
};
```

---

### 3. `src/components/project-planning/ProjectPlanning.tsx`

#### 변경 전

```tsx
// 4개의 useAutoSave 훅이 각각 개별 로드
const basicInfoHandler = useAutoSave<ProjectBasicInfo>({
  sessionId: activeSessionId,
  parentId: projectPlanId,
  defaultItem: createDefaultProjectBasicInfo,
  loadData: (sid) => projectBasicInfoApi.getAll(sid, projectPlanId),
  saveData: (sid, data) => projectBasicInfoApi.saveAll(sid, data, projectPlanId),
  debounceMs: 1000,
});

const goalsHandler = useAutoSave<ProjectGoal>({
  // ... 개별 loadData
});

const studyPlansHandler = useAutoSave<StudyPlan>({
  // ... 개별 loadData
});

const otherPlansHandler = useAutoSave<OtherPlan>({
  // ... 개별 loadData
});
```

#### 변경 후

```tsx
// 1. useAutoSave에 skipInitialLoad: true 설정
const basicInfoHandler = useAutoSave<ProjectBasicInfo>({
  sessionId: activeSessionId,
  parentId: projectPlanId,
  defaultItem: createDefaultProjectBasicInfo,
  loadData: (sid) => projectBasicInfoApi.getAll(sid, projectPlanId),
  saveData: (sid, data) => projectBasicInfoApi.saveAll(sid, data, projectPlanId),
  debounceMs: 1000,
  skipInitialLoad: true,  // 👈 추가
});

const goalsHandler = useAutoSave<ProjectGoal>({
  // ...
  skipInitialLoad: true,  // 👈 추가
});

const studyPlansHandler = useAutoSave<StudyPlan>({
  // ...
  skipInitialLoad: true,  // 👈 추가
});

const otherPlansHandler = useAutoSave<OtherPlan>({
  // ...
  skipInitialLoad: true,  // 👈 추가
});

// 2. 컴포넌트 마운트 시 모든 데이터를 한 번에 로드
useEffect(() => {
  const loadAllData = async () => {
    try {
      setIsInitializing(true);

      // 한 번의 API 호출로 모든 데이터 로드
      const allData = await loadAllProjectPlanningData(activeSessionId);

      // projectPlanId 설정
      if (allData.projectPlanId) {
        setProjectPlanId(allData.projectPlanId);
      } else {
        // 새로 생성 로직...
      }

      // 각 handler에 데이터 주입
      if (allData.basicInfo) {
        basicInfoHandler.setInitialData([allData.basicInfo]);
      } else {
        basicInfoHandler.setInitialData([]);
      }
      goalsHandler.setInitialData(allData.projectGoals);
      studyPlansHandler.setInitialData(allData.studyPlans);
      otherPlansHandler.setInitialData(allData.otherPlans);

    } catch (error) {
      toast.error('프로젝트 계획을 불러오는데 실패했습니다.');
    } finally {
      setIsInitializing(false);
    }
  };

  loadAllData();
}, [activeSessionId]);
```

---

### 4. `src/lib/api/time-management/selfObservations.ts`

#### 추가된 타입: `SelfObservationData`

```typescript
export interface SelfObservationData {
  settings: SelfObservation | null;
  records: SelfObservationRecord[];
}
```

#### 추가된 함수: `loadAllSelfObservationData()`

```typescript
export const loadAllSelfObservationData = async (sessionId: string): Promise<SelfObservationData> => {
  try {
    const response = await fetch(`/api/time-management/self-observations?sessionId=${sessionId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.data) {
      return { settings: null, records: [] };
    }

    const data = result.data;

    // settings 추출 (records 제외)
    const settings: SelfObservation = {
      id: data.id,
      sessionId: data.sessionId,
      userId: data.userId,
      observationDate: data.observationDate,
      observationStartDate: data.observationStartDate,
      observationEndDate: data.observationEndDate,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      selfObservationRecords: []
    };

    // records 추출
    const records: SelfObservationRecord[] = (data.selfObservationRecords || []).map((record: any) => ({
      id: record.id,
      selfObservationId: record.selfObservationId,
      activity: record.activity || '',
      startTime: record.startTime || 0,
      endTime: record.endTime || 0,
      satisfactionLevel: record.satisfactionLevel || 0,
      obstacleFactors: record.obstacleFactors || null,
      conversionMethod: record.conversionMethod || null,
      isAutoLoaded: record.isAutoLoaded || false,
      sourceTimeSlotId: record.sourceTimeSlotId || null,
      isFixed: record.isFixed || false,
      isNetStudy: record.isNetStudy || false,
      activityDate: record.activityDate || null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    }));

    return { settings, records };
  } catch (error) {
    console.error('[loadAllSelfObservationData] 로드 실패:', error);
    return { settings: null, records: [] };
  }
};
```

---

### 5. `src/components/time-management/sections/SelfObservationSection.tsx`

#### 변경 전

```tsx
// 2개의 useAutoSave 훅이 각각 개별 로드
const settingsHandler = useAutoSave<SelfObservation>({
  sessionId,
  defaultItem: createDefaultSelfObservation,
  loadData: selfObservationsApi.getAll,
  saveData: selfObservationsApi.saveAll,
  onLoad: (settings) => {
    // 초기 로드 시 레코드 자동 로드...
  },
});

const recordsHandler = useAutoSave<SelfObservationRecord>({
  sessionId,
  loadData: selfObservationRecordsApi.getAll,
  saveData: selfObservationRecordsApi.saveAll,
});
```

#### 변경 후

```tsx
// 초기 로딩 상태 추가
const [isInitializing, setIsInitializing] = useState(true);

// 1. useAutoSave에 skipInitialLoad: true 설정
const settingsHandler = useAutoSave<SelfObservation>({
  sessionId,
  defaultItem: createDefaultSelfObservation,
  loadData: selfObservationsApi.getAll,
  saveData: selfObservationsApi.saveAll,
  skipInitialLoad: true,  // 👈 추가
  onChange: (settings) => {
    // 날짜 변경 감지 로직...
  }
});

const recordsHandler = useAutoSave<SelfObservationRecord>({
  sessionId,
  loadData: selfObservationRecordsApi.getAll,
  saveData: selfObservationRecordsApi.saveAll,
  skipInitialLoad: true,  // 👈 추가
});

// 2. 컴포넌트 마운트 시 모든 데이터를 한 번에 로드
useEffect(() => {
  const loadAllData = async () => {
    try {
      setIsInitializing(true);

      // 한 번의 API 호출로 모든 데이터 로드
      const allData = await loadAllSelfObservationData(sessionId);

      // 각 handler에 데이터 주입
      if (allData.settings) {
        settingsHandler.setInitialData([allData.settings]);
        // 이전 날짜 값 설정
        previousDatesRef.current = {
          observationStartDate: allData.settings.observationStartDate,
          observationEndDate: allData.settings.observationEndDate
        };
      } else {
        settingsHandler.setInitialData([]);
      }
      recordsHandler.setInitialData(allData.records);

    } catch (error) {
      toast.error('자기 관찰 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsInitializing(false);
    }
  };

  loadAllData();
}, [sessionId]);
```

---

### 6. `src/lib/api/time-management/fixedScheduleSettings.ts`

#### 추가된 타입: `FixedScheduleData`

```typescript
export interface FixedScheduleData {
  settings: FixedScheduleSettings | null;
  timeSlots: TimeSlot[];
}
```

#### 추가된 함수: `loadAllFixedScheduleData()`

```typescript
export const loadAllFixedScheduleData = async (sessionId: string): Promise<FixedScheduleData> => {
  try {
    const response = await fetch(`/api/time-management/fixed-schedule-settings?sessionId=${sessionId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include'
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();

    if (!result.data || result.data.length === 0) {
      return { settings: null, timeSlots: [] };
    }

    const data = result.data[0];

    // settings 추출 (timeSlots 제외)
    const settings: FixedScheduleSettings = {
      id: data.id,
      userId: data.userId,
      sessionId: data.sessionId,
      name: data.name || '',
      startDate: data.startDate,
      endDate: data.endDate,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      timeSlots: []
    };

    // timeSlots 추출
    const timeSlots: TimeSlot[] = (data.timeSlots || []).map((slot: any) => ({
      id: slot.id,
      fixedScheduleId: slot.fixedScheduleId,
      startDateTime: slot.startDateTime,
      endDateTime: slot.endDateTime,
      activity: slot.activity || '',
      isFixed: slot.isFixed || false,
      isNetStudy: slot.isNetStudy || false,
      studyHours: slot.studyHours || null,
      netStudyTimeId: slot.netStudyTimeId || null,
      netStudyTime: slot.netStudyTime || null,
      createdAt: slot.createdAt,
      updatedAt: slot.updatedAt
    }));

    return { settings, timeSlots };
  } catch (error) {
    console.error('[loadAllFixedScheduleData] 로드 실패:', error);
    return { settings: null, timeSlots: [] };
  }
};
```

---

### 7. `src/components/time-management/sections/FixedScheduleSection.tsx`

#### 변경 전

```tsx
// 2개의 useAutoSave 훅이 각각 개별 로드
const settingsHandler = useAutoSave({
  sessionId,
  defaultItem: createDefaultFixedScheduleSettings,
  loadData: fixedScheduleSettingsApi.getAll,
  saveData: fixedScheduleSettingsApi.saveAll,
  onChange: (settings) => {
    // 달력 이동 로직...
  }
});

const timeSlotsHandler = useAutoSave({
  sessionId,
  loadData: timeSlotsApi.getAll,
  saveData: timeSlotsApi.saveAll,
});
```

#### 변경 후

```tsx
// 초기 로딩 상태 추가
const [isInitializing, setIsInitializing] = useState(true);

// 1. useAutoSave에 skipInitialLoad: true 설정
const settingsHandler = useAutoSave({
  sessionId,
  defaultItem: createDefaultFixedScheduleSettings,
  loadData: fixedScheduleSettingsApi.getAll,
  saveData: fixedScheduleSettingsApi.saveAll,
  skipInitialLoad: true,  // 👈 추가
  onChange: (settings) => {
    // 달력 이동 로직...
  }
});

const timeSlotsHandler = useAutoSave({
  sessionId,
  loadData: timeSlotsApi.getAll,
  saveData: timeSlotsApi.saveAll,
  skipInitialLoad: true,  // 👈 추가
});

// 2. 컴포넌트 마운트 시 모든 데이터를 한 번에 로드
useEffect(() => {
  const loadAllData = async () => {
    try {
      setIsInitializing(true);

      // 한 번의 API 호출로 모든 데이터 로드
      const allData = await loadAllFixedScheduleData(sessionId);

      // 각 handler에 데이터 주입
      if (allData.settings) {
        settingsHandler.setInitialData([allData.settings]);
        setFixedScheduleSettings(allData.settings);

        // 시작일이 있으면 달력 이동
        const rawStartDate = allData.settings.startDate;
        if (rawStartDate) {
          let startDateStr: string;
          if (rawStartDate instanceof Date) {
            startDateStr = rawStartDate.toISOString().split('T')[0] ?? '';
          } else {
            startDateStr = String(rawStartDate);
          }
          previousStartDateRef.current = startDateStr;

          if (timeSlotCalendarRef.current) {
            timeSlotCalendarRef.current.gotoDate(new Date(rawStartDate));
          }
        }
      } else {
        settingsHandler.setInitialData([]);
      }
      timeSlotsHandler.setInitialData(allData.timeSlots);

    } catch (error) {
      toast.error('고정 시간표 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsInitializing(false);
    }
  };

  loadAllData();
}, [sessionId]);
```

---

## 사용 가이드

### 새로운 섹션에 통합 로딩 패턴 적용하기

#### Step 1: 통합 로드 함수 만들기

```typescript
// src/lib/api/your-feature.ts

export interface YourFeatureData {
  mainData: MainType | null;
  subItems: SubItemType[];
}

export const loadAllYourFeatureData = async (sessionId: string): Promise<YourFeatureData> => {
  try {
    const response = await fetch(`/api/your-feature?sessionId=${sessionId}`, {
      credentials: 'include'
    });
    const result = await response.json();

    if (!result.data) {
      return { mainData: null, subItems: [] };
    }

    return {
      mainData: result.data,
      subItems: result.data.subItems || []
    };
  } catch (error) {
    return { mainData: null, subItems: [] };
  }
};
```

#### Step 2: 컴포넌트에서 사용하기

```tsx
// YourComponent.tsx

import { loadAllYourFeatureData } from '@/lib/api/your-feature';

export default function YourComponent({ sessionId }) {
  const [isInitializing, setIsInitializing] = useState(true);

  // useAutoSave에 skipInitialLoad: true 설정
  const mainHandler = useAutoSave<MainType>({
    sessionId,
    // ... 기타 설정
    skipInitialLoad: true,
  });

  const subHandler = useAutoSave<SubItemType>({
    sessionId,
    // ... 기타 설정
    skipInitialLoad: true,
  });

  // 통합 로드
  useEffect(() => {
    const loadAllData = async () => {
      try {
        setIsInitializing(true);

        const allData = await loadAllYourFeatureData(sessionId);

        if (allData.mainData) {
          mainHandler.setInitialData([allData.mainData]);
        } else {
          mainHandler.setInitialData([]);
        }
        subHandler.setInitialData(allData.subItems);

      } catch (error) {
        toast.error('데이터를 불러오는데 실패했습니다.');
      } finally {
        setIsInitializing(false);
      }
    };

    loadAllData();
  }, [sessionId]);

  // 렌더링
  if (isInitializing) {
    return <Loading />;
  }

  return (
    // ... UI
  );
}
```

---

## 효과

| 지표 | 변경 전 | 변경 후 |
|------|---------|---------|
| **프로젝트 계획 수립 API 호출** | 4회 | 1회 |
| **자기 관찰 API 호출** | 2회 | 1회 |
| **고정 시간표 API 호출** | 2회 | 1회 |
| **Race Condition** | 발생 가능 | 해결됨 |
| **부분 렌더링 버그** | 발생 | 해결됨 |
| **데이터 일관성** | 불보장 | 보장됨 |

---

## 주의사항

1. **백엔드 API가 관련 데이터를 한 번에 반환해야 함**
   - Prisma의 `include` 옵션 활용
   ```typescript
   const data = await prisma.projectPlan.findFirst({
     include: {
       projectGoals: true,
       studyPlans: true,
       otherPlans: true
     }
   });
   ```

2. **저장은 여전히 개별 API 사용**
   - 로드만 통합, 저장은 각 `useAutoSave`가 개별 처리
   - `saveData` 함수는 기존과 동일하게 동작

3. **`setInitialData()` 호출 시 저장 방지**
   - `isInitialLoadRef.current = true`로 설정되어 자동 저장이 트리거되지 않음
   - 다음 틱에서 플래그 해제되어 이후 변경은 정상적으로 저장됨

---

## 관련 파일

- `src/hooks/useAutoSave.ts` - 핵심 훅
- `src/lib/api/project-planning.ts` - 프로젝트 계획 API
- `src/lib/api/time-management/selfObservations.ts` - 자기 관찰 API
- `src/lib/api/time-management/fixedScheduleSettings.ts` - 고정 시간표 API
- `src/lib/api/study-subjects.ts` - 학습 현황 API
- `src/components/project-planning/ProjectPlanning.tsx` - 프로젝트 계획 컴포넌트
- `src/components/time-management/sections/SelfObservationSection.tsx` - 자기 관찰 컴포넌트
- `src/components/time-management/sections/FixedScheduleSection.tsx` - 고정 시간표 컴포넌트
- `src/components/time-management/sections/StudyStatusSection.tsx` - 학습 현황 컴포넌트

---

## 변경 이력

| 날짜 | 작업 내용 |
|------|----------|
| 2025-11-25 | 통합 데이터 로딩 패턴 도입 (프로젝트 계획 수립, 자기 관찰 분석) |
| 2025-11-25 | 고정 시간표 섹션에 통합 로딩 패턴 적용 |
| 2025-11-26 | 학습 현황 섹션(StudyStatusSection)에 통합 로딩 패턴 적용 |
