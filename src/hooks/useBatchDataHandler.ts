'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';

interface BatchConfig<T> {
  // API 설정
  apiEndpoint: string;
  sessionId: string;

  // 데이터 설정
  defaultItem: () => T;
  modelName: string;

  // 검증 함수 (선택사항)
  validate?: (items: T[]) => {
    hasData: boolean;
    isValid: boolean;
    missingItems: string[];
  };

  // 데이터 로드 함수
  loadData: (sessionId: string) => Promise<T[]>;
}

interface BatchOperations<T> {
  data: T[];
  originalData: T[];
  isLoading: boolean;
  isSaving: boolean;
  hasUnsavedChanges: boolean;

  // 데이터 조작
  addItem: (silentOrCustomData?: boolean | Partial<T>) => void;
  updateItem: (id: string, updates: Partial<T>) => void;
  deleteItem: (id: string) => void;

  // 저장 및 상태 체크
  saveAll: () => Promise<{
    success: boolean;
    serverErrors?: string[];
  }>;
  checkSaveStatus: () => Promise<{
    hasData: boolean;
    isValid: boolean;
    missingItems: string[];
  }>;

  // 데이터 새로고침
  reload: () => Promise<void>;
}

/**
 * 범용 배치 데이터 핸들러 훅
 * 모든 섹션에서 동일한 CRUD + 배치 저장 로직을 재사용
 */
export function useBatchDataHandler<T extends { id: string }>(
  config: BatchConfig<T>
): BatchOperations<T> {
  // 상태 관리
  const [data, setData] = useState<T[]>([]);
  const [originalData, setOriginalData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // 데이터 로드 함수
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const loadedData = await config.loadData(config.sessionId);
      setData(loadedData);
      setOriginalData([...loadedData]); // 원본 데이터 저장
    } catch (error) {
      toast.error('데이터를 불러올 수 없습니다.');
    } finally {
      setIsLoading(false);
    }
  }, [config.loadData, config.sessionId, config.modelName]);

  // 초기 데이터 로드
  useEffect(() => {
    loadData();
  }, [config.sessionId]);

  // 저장 안 된 변경사항 감지 (circular reference 안전 처리)
  const hasUnsavedChanges = useMemo(() => {
    // 간단한 비교: 길이와 ID 목록 비교
    if (data.length !== originalData.length) return true;

    const dataIds = data.map((item: any) => item.id).sort().join(',');
    const originalIds = originalData.map((item: any) => item.id).sort().join(',');

    if (dataIds !== originalIds) return true;

    // 각 항목의 내용 비교 (circular reference 방지)
    try {
      const dataStr = JSON.stringify(data, (key, value) => {
        // DOM 요소나 함수는 제외
        if (typeof value === 'object' && value instanceof HTMLElement) return undefined;
        if (typeof value === 'function') return undefined;
        return value;
      });
      const originalStr = JSON.stringify(originalData, (key, value) => {
        if (typeof value === 'object' && value instanceof HTMLElement) return undefined;
        if (typeof value === 'function') return undefined;
        return value;
      });
      return dataStr !== originalStr;
    } catch (error) {
      // JSON.stringify 실패 시 변경사항 있음으로 간주
      return true;
    }
  }, [data, originalData]);

  // 페이지 이탈 시 경고
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; // Chrome requires returnValue to be set
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // 아이템 추가
  const addItem = useCallback((silentOrCustomData?: boolean | Partial<T>) => {
    let newItem: T;
    let silent = false;

    if (typeof silentOrCustomData === 'boolean') {
      // 기존 방식: boolean 값이 전달된 경우
      silent = silentOrCustomData;
      newItem = config.defaultItem();
    } else if (silentOrCustomData && typeof silentOrCustomData === 'object') {
      // 새로운 방식: 커스텀 데이터가 전달된 경우
      silent = false;
      const defaultItem = config.defaultItem();
      newItem = { ...defaultItem, ...silentOrCustomData };
    } else {
      // 기본값
      newItem = config.defaultItem();
    }

    setData(prev => [...prev, newItem]);
    if (!silent) {
      toast.success('새 항목이 추가되었습니다. 저장 버튼을 눌러 저장해주세요.');
    }
  }, [config]);

  // 아이템 수정
  const updateItem = useCallback((id: string, updates: Partial<T>) => {
    // 간단한 업데이트 - 안전한 타입만 허용
    const sanitizedUpdates: Partial<T> = {};
    for (const [key, value] of Object.entries(updates)) {
      // 원시 타입과 Date 객체 허용
      if (value === null || value === undefined ||
          typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ||
          value instanceof Date) {
        (sanitizedUpdates as any)[key] = value;
      }
    }

    setData(prev =>
      prev.map(item =>
        item.id === id ? { ...item, ...sanitizedUpdates } : item
      )
    );
  }, []);

  // 아이템 삭제
  const deleteItem = useCallback((id: string) => {
    if (window.confirm('이 항목을 삭제하시겠습니까?')) {
      setData(prev => prev.filter(item => item.id !== id));
      toast.success('항목이 삭제되었습니다. 저장 버튼을 눌러 저장해주세요.');
    }
  }, []);

  // 변경사항 감지 및 배치 저장
  const saveAll = useCallback(async () => {
    if (!data.length) {
      return { success: true }; // 데이터가 없으면 성공으로 간주
    }

    setIsSaving(true);
    try {
      // 현재 DB 데이터와 비교하여 배치 작업 구성
      const currentDbIds = originalData.map(item => item.id);
      const newDataIds = data.map(item => item.id);

      const operations = {
        create: [] as any[],
        update: [] as any[],
        delete: [] as string[]
      };

      // 삭제할 항목들 (DB에는 있지만 현재 데이터에는 없음)
      const itemsToDelete = currentDbIds.filter(id => !newDataIds.includes(id));
      operations.delete = itemsToDelete;

      // 추가/수정할 항목들
      for (const item of data) {
        const isNewItem = item.id.startsWith('temp-') || item.id.startsWith(Date.now().toString());

        if (isNewItem) {
          // 새 항목 생성 (id 제외하고 전송)
          const { id, ...itemData } = item;
          operations.create.push(itemData);
        } else {
          // 기존 항목의 경우 원본과 비교해서 변경된 경우에만 업데이트
          const originalItem = originalData.find(orig => orig.id === item.id);

          if (originalItem) {
            // 변경된 필드만 식별
            const changedFields: any = {};
            let hasChanges = false;

            // 모든 필드 비교 (id 제외)
            for (const [key, value] of Object.entries(item)) {
              if (key !== 'id' && originalItem[key as keyof T] !== value) {
                changedFields[key] = value;
                hasChanges = true;
              }
            }

            // 실제 변경사항이 있는 경우에만 업데이트 배열에 추가
            if (hasChanges) {
              operations.update.push({
                id: item.id,
                data: changedFields
              });
            }
          }
        }
      }

      // 배치 API 호출
      if (operations.create.length > 0 || operations.update.length > 0 || operations.delete.length > 0) {
        // 간단한 데이터 정제 - 안전한 타입만 허용
        const sanitizeData = (obj: any): any => {
          // 원시 타입과 Date 객체는 그대로 반환
          if (obj === null || obj === undefined ||
              typeof obj === 'string' || typeof obj === 'number' || typeof obj === 'boolean' ||
              obj instanceof Date) {
            return obj;
          }

          // 배열 처리
          if (Array.isArray(obj)) {
            return obj.map(sanitizeData);
          }

          // 객체 처리 - plain object만 허용
          if (obj && typeof obj === 'object' && obj.constructor === Object) {
            const sanitized: any = {};
            for (const [key, value] of Object.entries(obj)) {
              sanitized[key] = sanitizeData(value);
            }
            return sanitized;
          }

          // DOM 요소, React 객체, 함수 등은 제외
          return undefined;
        };

        const sanitizedOperations = sanitizeData(operations);

        const response = await fetch(config.apiEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            sessionId: config.sessionId,
            operations: sanitizedOperations
          }),
        });

        if (!response.ok) {
          throw new Error(`저장 실패: ${response.status}`);
        }

        const result = await response.json();

        // 저장 후 최신 데이터 다시 로드
        await loadData();

        // 결과에 따른 세분화된 메시지
        if (result.results) {
          const { created, updated, deleted, errors } = result.results;
          const messages = [];

          if (created?.length > 0) messages.push(`${created.length}개 생성`);
          if (updated?.length > 0) messages.push(`${updated.length}개 수정`);
          if (deleted?.length > 0) messages.push(`${deleted.length}개 삭제`);

          // 에러가 있는 경우 상세 처리
          if (errors?.length > 0) {
            // 에러를 사용자 친화적 형식으로 변환
            const formattedErrors = errors.map((err: any) => {
              if (err.operation === 'create' && err.index !== undefined) {
                // create 작업: operations.create 배열의 index로 data 배열에서의 위치 찾기
                // 새로 생성하려는 항목들은 data 배열 끝에서부터 시작
                const newItemsStartIndex = data.length - operations.create.length;
                const actualIndex = newItemsStartIndex + err.index;
                return `${actualIndex + 1}번째 항목: ${err.error}`;
              } else if (err.operation === 'update' && err.id) {
                // update 작업: id로 data 배열에서 찾기
                const itemIndex = data.findIndex((item: any) => item.id === err.id);
                if (itemIndex >= 0) {
                  return `${itemIndex + 1}번째 항목: ${err.error}`;
                }
                return `항목 수정 실패: ${err.error}`;
              } else if (err.operation === 'delete') {
                return `항목 삭제 실패: ${err.error}`;
              }
              return err.error || '알 수 없는 오류';
            });

            // 롤백: 저장 전 상태로 복원
            setData([...originalData]);
            toast.error(`${config.modelName}: ${errors.length}개 항목 처리 실패`, {
              duration: 4000,
              description: '이전 상태로 복원되었습니다.'
            });

            // 에러 정보 반환
            return { success: false, serverErrors: formattedErrors };
          }

          if (messages.length > 0) {
            toast.success(`${config.modelName}: ${messages.join(', ')}되었습니다.`, {
              duration: 3000
            });
          } else if (operations.create.length > 0 || operations.update.length > 0) {
            // 작업이 있었지만 실제로는 변경사항이 없었던 경우
            toast.info(`${config.modelName}: 이미 최신 상태입니다.`);
          }
        } else {
          toast.success(`${config.modelName}이 저장되었습니다.`, {
            duration: 3000
          });
        }

        // 성공 반환
        return { success: true };
      }

      // 배치 작업이 없는 경우 (변경사항 없음)
      return { success: true };
    } catch (error) {
      // 롤백: 저장 전 상태로 복원
      setData([...originalData]);

      toast.error('저장 중 오류가 발생했습니다.', {
        duration: 4000,
        description: '이전 상태로 복원되었습니다.'
      });

      // 에러 반환
      return {
        success: false,
        serverErrors: ['저장 중 오류가 발생했습니다.']
      };
    } finally {
      setIsSaving(false);
    }
  }, [data, originalData, config, loadData]);

  // 저장 상태 체크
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
  }, [data, config]);

  return {
    data,
    originalData,
    isLoading,
    isSaving,
    hasUnsavedChanges,
    addItem,
    updateItem,
    deleteItem,
    saveAll,
    checkSaveStatus,
    reload: loadData
  };
}