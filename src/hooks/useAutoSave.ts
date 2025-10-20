'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface AutoSaveConfig<T> {
  // 데이터 설정
  sessionId: string;
  defaultItem: () => T;

  // 검증 함수 (선택사항)
  validate?: (items: T[]) => {
    hasData: boolean;
    isValid: boolean;
    missingItems: string[];
  };

  // 데이터 로드 함수
  loadData: (sessionId: string) => Promise<T[]>;

  // 데이터 저장 함수
  saveData: (sessionId: string, data: T[]) => Promise<void>;

  // Auto-save 지연 시간 (밀리초, 기본 1000ms = 1초)
  debounceMs?: number;
}

interface AutoSaveOperations<T> {
  data: T[];
  isLoading: boolean;
  isSaving: boolean;

  // 데이터 조작
  addItem: (customData?: Partial<T>) => void;
  updateItem: (id: string, updates: Partial<T>) => void;
  deleteItem: (id: string) => void;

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

  // Debounce 지연 시간 (기본 1초)
  const debounceMs = config.debounceMs ?? 1000;

  // 데이터 로드
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const loadedData = await config.loadData(config.sessionId);
      setData(loadedData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
      isInitialLoadRef.current = false;
    }
  }, [config.loadData, config.sessionId]);

  // 초기 데이터 로드
  useEffect(() => {
    loadData();
  }, [config.sessionId]);

  // Auto-save 함수
  const autoSave = useCallback(async () => {
    if (isInitialLoadRef.current) return; // 초기 로드 시에는 저장 안 함

    try {
      setIsSaving(true);
      await config.saveData(config.sessionId, data);
      // 클라이언트에서 UUID를 생성하므로 reload 불필요
    } catch (error) {
      console.error('Auto-save failed:', error);
    } finally {
      setIsSaving(false);
    }
  }, [data, config.sessionId, config.saveData]);

  // 데이터 변경 시 Debounced auto-save
  useEffect(() => {
    if (isInitialLoadRef.current) return; // 초기 로드 중에는 저장 안 함

    // 기존 타이머 취소
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    // 새 타이머 설정
    saveTimerRef.current = setTimeout(() => {
      autoSave();
    }, debounceMs);

    // 클린업: 페이지를 벗어날 때 즉시 저장
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        // 타이머가 남아있다면 즉시 저장 (페이지 이동 시)
        autoSave();
      }
    };
  }, [data, debounceMs, autoSave]);

  // 아이템 추가
  const addItem = useCallback((customData?: Partial<T>) => {
    const defaultItem = config.defaultItem();
    // customData가 실제 객체이고 이벤트 객체가 아닌 경우에만 병합
    const isValidCustomData = customData &&
      typeof customData === 'object' &&
      !('nativeEvent' in customData) &&
      !('target' in customData);
    const newItem = isValidCustomData ? { ...defaultItem, ...customData } : defaultItem;
    setData(prev => [...prev, newItem]);
  }, [config.defaultItem]);

  // 아이템 수정
  const updateItem = useCallback((id: string, updates: Partial<T>) => {
    setData(prev =>
      prev.map(item =>
        item.id === id ? { ...item, ...updates } : item
      )
    );
  }, []);

  // 아이템 삭제
  const deleteItem = useCallback((id: string) => {
    if (window.confirm('이 항목을 삭제하시겠습니까?')) {
      setData(prev => prev.filter(item => item.id !== id));
    }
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
    if (config.validate) {
      return config.validate(data);
    }

    // 기본 검증: 데이터가 있는지만 확인
    const hasData = data.length > 0;
    return {
      hasData,
      isValid: hasData,
      missingItems: hasData ? [] : ['데이터가 없습니다']
    };
  }, [data, config.validate]);

  return {
    data,
    isLoading,
    isSaving,
    addItem,
    updateItem,
    deleteItem,
    saveNow,
    checkSaveStatus,
    reload: loadData
  };
}
