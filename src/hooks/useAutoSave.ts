'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { toast } from 'sonner';
import { debounce } from 'lodash';

interface UseAutoSaveOptions<T> {
  data: T;
  saveFunction: (data: T) => Promise<void>;
  delay?: number;
  enabled?: boolean;
}

interface UseAutoSaveReturn {
  isSaving: boolean;
  lastSaved: Date | null;
  hasUnsavedChanges: boolean;
  forceSave: () => Promise<void>;
}

export function useAutoSave<T>({
  data,
  saveFunction,
  delay = 500,
  enabled = true
}: UseAutoSaveOptions<T>): UseAutoSaveReturn {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastDataString, setLastDataString] = useState<string>('');

  // 강제 저장 함수
  const forceSave = useCallback(async () => {
    if (!enabled || !data) return;
    
    setIsSaving(true);
    try {
      await saveFunction(data);
      setLastSaved(new Date());
      setHasUnsavedChanges(false);
      setLastDataString(JSON.stringify(data));
      toast.success('저장 완료');
    } catch (error) {
      console.error('저장 실패:', error);
      toast.error('저장에 실패했습니다');
      throw error;
    } finally {
      setIsSaving(false);
    }
  }, [data, saveFunction, enabled]);

  // 디바운스된 자동 저장 함수
  const debouncedSave = useMemo(
    () => debounce(async (dataToSave: T) => {
      if (!enabled) return;
      
      setIsSaving(true);
      try {
        await saveFunction(dataToSave);
        setLastSaved(new Date());
        setHasUnsavedChanges(false);
        setLastDataString(JSON.stringify(dataToSave));
        // 자동 저장은 조용히 처리 (토스트 없음)
      } catch (error) {
        console.error('자동 저장 실패:', error);
        toast.error('자동 저장에 실패했습니다');
      } finally {
        setIsSaving(false);
      }
    }, delay),
    [saveFunction, delay, enabled]
  );

  // 데이터 변경 감지 및 자동 저장 트리거
  useEffect(() => {
    if (!enabled || !data) return;

    const currentDataString = JSON.stringify(data);
    
    // 초기 로드가 아니고 데이터가 실제로 변경된 경우
    if (lastDataString && currentDataString !== lastDataString) {
      setHasUnsavedChanges(true);
      debouncedSave(data);
    } else if (!lastDataString) {
      // 초기 데이터 설정
      setLastDataString(currentDataString);
    }
  }, [data, debouncedSave, lastDataString, enabled]);

  // 컴포넌트 언마운트 시 디바운스 정리
  useEffect(() => {
    return () => {
      debouncedSave.cancel();
    };
  }, [debouncedSave]);

  return {
    isSaving,
    lastSaved,
    hasUnsavedChanges,
    forceSave
  };
}