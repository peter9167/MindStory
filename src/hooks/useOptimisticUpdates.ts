import { useState, useCallback } from 'react';

/**
 * 낙관적 업데이트를 위한 커스텀 훅
 * 사용자가 데이터를 수정할 때 즉시 UI를 업데이트하고,
 * 백그라운드에서 서버 동기화를 수행합니다.
 */
export function useOptimisticUpdates<T>(
  initialData: T[],
  apiUpdateFn: (data: T[]) => Promise<T[]>
) {
  const [data, setData] = useState<T[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 낙관적 업데이트 (즉시 UI 반영)
  const optimisticUpdate = useCallback((newData: T[]) => {
    setData(newData);
  }, []);

  // 서버 동기화 (백그라운드)
  const syncWithServer = useCallback(async (dataToSync: T[]) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const syncedData = await apiUpdateFn(dataToSync);
      setData(syncedData);
      return syncedData;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
      // 에러 시 이전 데이터로 롤백
      setData(initialData);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [apiUpdateFn, initialData]);

  // 디바운스된 저장 (연속된 변경사항을 모아서 처리)
  const [saveTimeout, setSaveTimeout] = useState<NodeJS.Timeout | null>(null);
  
  const debouncedSave = useCallback((dataToSave: T[], delay = 1000) => {
    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }
    
    const newTimeout = setTimeout(() => {
      syncWithServer(dataToSave);
    }, delay);
    
    setSaveTimeout(newTimeout);
  }, [saveTimeout, syncWithServer]);

  return {
    data,
    isLoading,
    error,
    optimisticUpdate,
    syncWithServer,
    debouncedSave,
  };
}

/**
 * 배치 저장을 위한 커스텀 훅
 */
export function useBatchSave() {
  const [pendingChanges, setPendingChanges] = useState<Map<string, any>>(new Map());
  const [isAutoSaving, setIsAutoSaving] = useState(false);

  const addChange = useCallback((key: string, data: any) => {
    console.log('🔥 [useBatchSave] addChange 호출:', { key, dataLength: data?.length || 'N/A' });
    setPendingChanges(prev => {
      const newMap = new Map(prev.set(key, data));
      console.log('🔥 [useBatchSave] pendingChanges 업데이트:', Array.from(newMap.keys()));
      return newMap;
    });
  }, []);

  const clearChanges = useCallback(() => {
    setPendingChanges(new Map());
  }, []);

  const saveAll = useCallback(async (sessionId: string, batchSaveFn: (data: any) => Promise<any>) => {
    if (pendingChanges.size === 0) return;

    setIsAutoSaving(true);
    try {
      const dataToSave = Object.fromEntries(pendingChanges);
      console.log('[useBatchSave] 저장할 데이터:', { sessionId, ...dataToSave });
      await batchSaveFn({ sessionId, ...dataToSave });
      clearChanges();
    } catch (error) {
      console.error('배치 저장 실패:', error);
      throw error;
    } finally {
      setIsAutoSaving(false);
    }
  }, [pendingChanges, clearChanges]);

  return {
    pendingChanges: Object.fromEntries(pendingChanges),
    addChange,
    clearChanges,
    saveAll,
    isAutoSaving,
    hasPendingChanges: pendingChanges.size > 0,
  };
}