'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface AutoSaveConfig<T> {
  // 데이터 설정
  sessionId: string;
  defaultItem: () => T;

  // 부모 엔티티 ID (projectPlanId, strategicSelectionId 등) - 변경 시 데이터 재로드
  parentId?: string | null;

  // 검증 함수 (선택사항)
  validate?: (items: T[]) => {
    hasData: boolean;
    isValid: boolean;
    missingItems: string[];
  };

  // 데이터 로드 함수 (skipInitialLoad가 true면 사용하지 않음)
  loadData: (sessionId: string) => Promise<T[]>;

  // 데이터 저장 함수
  saveData: (sessionId: string, data: T[]) => Promise<void>;

  // Auto-save 지연 시간 (밀리초, 기본 1000ms = 1초)
  debounceMs?: number;

  // 데이터 변경 시 콜백 (초기 로드 제외)
  onChange?: (data: T[]) => void;

  // 데이터 로드 완료 시 콜백
  onLoad?: (data: T[]) => void;

  // 초기 로드 스킵 여부 (외부에서 데이터를 주입할 때 사용)
  skipInitialLoad?: boolean;
}

interface AutoSaveOperations<T> {
  data: T[];
  isLoading: boolean;
  isSaving: boolean;

  // 데이터 조작
  addItem: (customData?: Partial<T>) => T;
  addItems: (items: T[]) => void;
  updateItem: (id: string, updates: Partial<T>) => void;
  deleteItem: (id: string) => void;
  reorderItems: (reorderedData: T[]) => void;

  // 수동 저장 (필요시)
  saveNow: () => Promise<void>;

  // 상태 체크
  checkSaveStatus: () => Promise<{
    hasData: boolean;
    isValid: boolean;
    missingItems: string[];
  }>;

  // 데이터 새로고침
  reload: () => Promise<void>;

  // 초기 데이터 설정 (외부에서 데이터를 주입할 때 사용)
  setInitialData: (items: T[]) => void;
}

/**
 * Auto-save 훅 - Debounced 방식으로 자동 저장
 * 기존 useBatchDataHandler의 복잡한 배치 로직을 제거하고 단순화
 */
export function useAutoSave<T extends { id: string }>(
  config: AutoSaveConfig<T>
): AutoSaveOperations<T> {
  // 상태 관리
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Debounce 타이머
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialLoadRef = useRef(true);
  // skipInitialLoad=true일 때 setInitialData가 호출될 때까지 저장 막기
  const isWaitingForInitialDataRef = useRef(config.skipInitialLoad ?? false);

  // 최신 데이터와 config를 ref로 저장 (언마운트 시 사용)
  const dataRef = useRef(data);
  const configRef = useRef(config);

  useEffect(() => {
    dataRef.current = data;
    configRef.current = config;
  }, [data, config]);

  // Debounce 지연 시간 (기본 1초)
  const debounceMs = config.debounceMs ?? 1000;

  // 데이터 로드
  const loadData = useCallback(async () => {
    console.log('[useAutoSave] loadData 호출됨:', {
      sessionId: configRef.current.sessionId,
      parentId: configRef.current.parentId,
      timestamp: new Date().toISOString()
    });

    try {
      setIsLoading(true);
      isInitialLoadRef.current = true; // 로드 시작 시 초기 로드로 표시
      const loadedData = await configRef.current.loadData(configRef.current.sessionId);

      console.log('[useAutoSave] 데이터 로드 완료:', {
        dataLength: loadedData.length,
        parentId: configRef.current.parentId,
        data: loadedData
      });

      setData(loadedData);

      // onLoad 콜백 호출
      if (configRef.current.onLoad) {
        configRef.current.onLoad(loadedData);
      }
    } catch (error) {
      console.error('[useAutoSave] Failed to load data:', error);
    } finally {
      setIsLoading(false);
      isInitialLoadRef.current = false;
    }
  }, []); // dependency 제거 - ref 사용

  // 초기 데이터 로드 (sessionId 또는 parentId 변경 시 재로드)
  // skipInitialLoad가 true면 로드하지 않음 (외부에서 setInitialData로 데이터 주입)
  useEffect(() => {
    if (config.skipInitialLoad) {
      console.log('[useAutoSave] skipInitialLoad=true, 초기 로드 스킵');
      setIsLoading(false);
      isInitialLoadRef.current = false;
      return;
    }
    console.log('[useAutoSave] useEffect 트리거됨:', {
      sessionId: config.sessionId,
      parentId: config.parentId
    });
    loadData();
  }, [config.sessionId, config.parentId, config.skipInitialLoad]);

  // Auto-save 함수
  const autoSave = useCallback(async () => {
    if (isInitialLoadRef.current) {
      console.log('[useAutoSave] ⏭️ autoSave 스킵 (초기 로드 중)');
      return; // 초기 로드 시에는 저장 안 함
    }
    if (isWaitingForInitialDataRef.current) {
      console.log('[useAutoSave] ⏭️ autoSave 스킵 (setInitialData 대기 중)');
      return; // setInitialData 호출 전에는 저장 안 함
    }

    console.log('[useAutoSave] 💾 autoSave 시작:', {
      sessionId: configRef.current.sessionId,
      dataLength: dataRef.current.length,
      timestamp: new Date().toISOString()
    });

    try {
      setIsSaving(true);
      await configRef.current.saveData(configRef.current.sessionId, dataRef.current);
      console.log('[useAutoSave] ✅ autoSave 성공');
      // 클라이언트에서 UUID를 생성하므로 reload 불필요
    } catch (error) {
      console.error('[useAutoSave] ❌ Auto-save failed:', error);
    } finally {
      setIsSaving(false);
    }
  }, []); // dependency 제거 - ref 사용

  // 데이터 변경 시 Debounced auto-save
  useEffect(() => {
    if (isInitialLoadRef.current) return; // 초기 로드 중에는 저장 안 함
    if (isWaitingForInitialDataRef.current) return; // setInitialData 대기 중에는 저장 안 함

    console.log('[useAutoSave] ⏰ 데이터 변경 감지, debounce 타이머 설정:', {
      dataLength: data.length,
      debounceMs,
      timestamp: new Date().toISOString()
    });

    // 기존 타이머 취소
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    // 새 타이머 설정
    saveTimerRef.current = setTimeout(() => {
      console.log('[useAutoSave] ⏰ Debounce 완료, autoSave 호출');
      autoSave();
    }, debounceMs);

    // 클린업: 타이머만 취소
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [data, debounceMs, autoSave]);

  // 데이터 변경 시 onChange 콜백 호출
  useEffect(() => {
    if (isInitialLoadRef.current) return; // 초기 로드 시에는 호출 안 함

    if (configRef.current.onChange) {
      configRef.current.onChange(data);
    }
  }, [data]);

  // 언마운트 시에만 즉시 저장
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }

      // 빈 배열이면 저장하지 않음 (다른 컴포넌트의 데이터를 삭제하지 않도록)
      if (dataRef.current.length === 0) {
        return;
      }

      // 언마운트 시에만 즉시 저장 (ref 사용으로 최신 데이터 보장)
      configRef.current.saveData(configRef.current.sessionId, dataRef.current).catch(err => {
        console.error('Unmount save failed:', err);
      });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // 빈 dependency - 언마운트 시에만 실행

  // 아이템 추가
  const addItem = useCallback((customData?: Partial<T>): T => {
    const defaultItem = configRef.current.defaultItem();
    // customData가 실제 객체이고 이벤트 객체가 아닌 경우에만 병합
    const isValidCustomData = customData &&
      typeof customData === 'object' &&
      !('nativeEvent' in customData) &&
      !('target' in customData);

    // sortOrder 계산 (기존 배열의 마지막 순서 + 1)
    const maxSortOrder = dataRef.current.reduce((max, item: any) => {
      const order = item.sortOrder ?? 0;
      return order > max ? order : max;
    }, -1);

    // executionOrder 계산 (기존 배열의 마지막 순서 + 1)
    const maxExecutionOrder = dataRef.current.reduce((max, item: any) => {
      const order = item.executionOrder;
      return order !== null && order !== undefined && order > max ? order : max;
    }, -1);

    const newItem = isValidCustomData
      ? { ...defaultItem, ...customData, sortOrder: maxSortOrder + 1, executionOrder: maxExecutionOrder + 1 }
      : { ...defaultItem, sortOrder: maxSortOrder + 1, executionOrder: maxExecutionOrder + 1 };

    setData(prev => [...prev, newItem]);
    return newItem; // 생성된 아이템 반환
  }, []); // dependency 제거 - ref 사용

  // 여러 아이템 한 번에 추가
  const addItems = useCallback((items: T[]) => {
    setData(prev => [...prev, ...items]);
  }, []);

  // 아이템 수정
  const updateItem = useCallback((id: string, updates: Partial<T>) => {
    setData(prev =>
      prev.map(item =>
        item.id === id ? { ...item, ...updates } : item
      )
    );
  }, []);

  // 아이템 삭제 (confirm은 호출하는 쪽에서 처리)
  const deleteItem = useCallback((id: string) => {
    console.log('[useAutoSave] 🗑️ deleteItem 호출됨:', { id, timestamp: new Date().toISOString() });
    setData(prev => {
      const filtered = prev.filter(item => item.id !== id);
      console.log('[useAutoSave] 삭제 후 데이터:', {
        before: prev.length,
        after: filtered.length,
        deletedId: id
      });
      return filtered;
    });
  }, []);

  // 아이템 순서 변경 (드래그 앤 드롭)
  const reorderItems = useCallback((reorderedData: T[]) => {
    setData(prev => {
      // 1. reorderedData의 ID 목록 추출
      const reorderedIds = new Set(reorderedData.map(item => item.id));

      // 2. 기존 데이터에서 reorderedData에 포함되지 않은 항목만 유지
      const unchangedItems = prev.filter(item => !reorderedIds.has(item.id));

      // 3. reorderedData에 executionOrder 추가
      const reorderedWithOrder = reorderedData.map((item, index) => ({
        ...item,
        executionOrder: index
      })) as T[];

      // 4. 병합: 변경되지 않은 항목 + 재정렬된 항목
      return [...unchangedItems, ...reorderedWithOrder];
    });
  }, []);

  // 즉시 저장 (수동 저장)
  const saveNow = useCallback(async () => {
    // 진행 중인 타이머 취소
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    // 즉시 저장
    await autoSave();
  }, [autoSave]);

  // 저장 상태 체크 (검증)
  const checkSaveStatus = useCallback(async () => {
    if (configRef.current.validate) {
      return configRef.current.validate(dataRef.current);
    }

    // 기본 검증: 데이터가 있는지만 확인
    const hasData = dataRef.current.length > 0;
    return {
      hasData,
      isValid: hasData,
      missingItems: hasData ? [] : ['데이터가 없습니다']
    };
  }, []); // dependency 제거 - ref 사용

  // 초기 데이터 설정 (외부에서 데이터를 주입할 때 사용)
  // skipInitialLoad=true와 함께 사용
  const setInitialData = useCallback((items: T[]) => {
    console.log('[useAutoSave] setInitialData 호출됨:', { itemCount: items.length });
    isInitialLoadRef.current = true; // 초기 로드로 표시 (저장 방지)
    setData(items);
    setIsLoading(false);
    // 다음 틱에서 초기 로드 플래그 해제 (이후 변경은 저장되도록)
    setTimeout(() => {
      isInitialLoadRef.current = false;
      isWaitingForInitialDataRef.current = false; // setInitialData 대기 상태 해제
    }, 0);
  }, []);

  return {
    data,
    isLoading,
    isSaving,
    addItem,
    addItems,
    updateItem,
    deleteItem,
    reorderItems,
    saveNow,
    checkSaveStatus,
    reload: loadData,
    setInitialData
  };
}
