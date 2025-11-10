import { useState, useCallback } from 'react';
import type { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

/**
 * 드래그 앤 드롭 테이블 훅
 *
 * 기능:
 * - 테이블 행의 순서 변경을 처리
 * - 드래그 앤 드롭 이벤트 관리
 * - 순서 변경 시 콜백 실행
 *
 * @param initialItems - 초기 아이템 배열
 * @param onReorder - 순서 변경 시 호출될 콜백 함수
 */
export function useDraggableTable<T extends { id: string }>(
  initialItems: T[],
  onReorder?: (items: T[]) => void
) {
  const [items, setItems] = useState<T[]>(initialItems);

  /**
   * 드래그 종료 이벤트 핸들러
   */
  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    let reorderedItems: T[] | null = null;

    setItems((currentItems) => {
      const oldIndex = currentItems.findIndex((item) => item.id === active.id);
      const newIndex = currentItems.findIndex((item) => item.id === over.id);

      if (oldIndex === -1 || newIndex === -1) {
        return currentItems;
      }

      reorderedItems = arrayMove(currentItems, oldIndex, newIndex);
      return reorderedItems;
    });

    // setState 외부에서 콜백 실행 (렌더 페이즈 외부)
    if (reorderedItems && onReorder) {
      onReorder(reorderedItems);
    }
  }, [onReorder]);

  /**
   * 외부에서 아이템 업데이트 (data prop 변경 시)
   */
  const updateItems = useCallback((newItems: T[]) => {
    setItems(newItems);
  }, []);

  return {
    items,
    handleDragEnd,
    updateItems
  };
}
