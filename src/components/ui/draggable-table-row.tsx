'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { TableRow } from '@/components/ui/table';
import type { ReactNode } from 'react';

interface DraggableTableRowProps {
  id: string;
  children: ReactNode;
  isEditMode: boolean;
  className?: string;
}

/**
 * 드래그 가능한 테이블 행 컴포넌트
 *
 * 기능:
 * - 드래그 앤 드롭으로 행의 순서 변경
 * - 편집 모드에서만 드래그 핸들 표시
 * - 부드러운 드래그 애니메이션
 */
export function DraggableTableRow({
  id,
  children,
  isEditMode,
  className = ''
}: DraggableTableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  };

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={`${className} ${isDragging ? 'z-50' : ''}`}
    >
      {isEditMode && (
        <td className="px-2 py-3 bg-white cursor-grab active:cursor-grabbing">
          <div {...attributes} {...listeners}>
            <GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </div>
        </td>
      )}
      {children}
    </TableRow>
  );
}
