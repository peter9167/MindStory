'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  items: string[];
}

/**
 * 에러 메시지를 항목별로 그룹화
 *
 * 예시:
 * Input: ["1번째 항목: 과목명이 비어있습니다", "1번째 항목: 교재명이 비어있습니다", "2번째 항목: 목적이 비어있습니다"]
 * Output: Map {
 *   "1번째 항목" => ["과목명이 비어있습니다", "교재명이 비어있습니다"],
 *   "2번째 항목" => ["목적이 비어있습니다"]
 * }
 */
function groupErrorsByItem(items: string[]): Map<string, string[]> {
  const grouped = new Map<string, string[]>();

  items.forEach(item => {
    // "N번째 항목: 필드명이 비어있습니다" 형식 파싱
    const match = item.match(/^(\d+번째 항목):\s*(.+)$/);

    if (match) {
      const [, itemLabel, field] = match;
      if (!grouped.has(itemLabel)) {
        grouped.set(itemLabel, []);
      }
      grouped.get(itemLabel)!.push(field);
    } else {
      // 그룹화되지 않는 일반 메시지 (예: "최소 1개 이상...")
      if (!grouped.has('general')) {
        grouped.set('general', []);
      }
      grouped.get('general')!.push(item);
    }
  });

  return grouped;
}

export default function ValidationModal({ isOpen, onClose, title, items }: ValidationModalProps) {
  const groupedErrors = groupErrorsByItem(items);

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-md animate-in fade-in-0 zoom-in-95 bg-[#f0fdf7] border-[#dcfce9]">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-secondary-600">
            <AlertCircle className="h-5 w-5 animate-pulse" />
            다음 항목을 확인해주세요
          </AlertDialogTitle>
        </AlertDialogHeader>

        <div className="py-4 max-h-[400px] overflow-y-auto">
          {Array.from(groupedErrors.entries()).map(([itemLabel, fields]) => (
            <div key={itemLabel} className="mb-4 last:mb-0">
              {itemLabel !== 'general' ? (
                <>
                  <p className="font-semibold text-gray-900 mb-2">{itemLabel}</p>
                  <ul className="space-y-1 pl-4">
                    {fields.map((field, idx) => (
                      <li key={idx} className="text-sm text-gray-700 flex items-start">
                        <span className="mr-2 text-secondary-600">•</span>
                        <span>{field}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <ul className="space-y-2">
                  {fields.map((field, idx) => (
                    <li key={idx} className="text-sm text-gray-700 flex items-start">
                      <span className="mr-2 text-secondary-600">•</span>
                      <span>{field}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>

        <AlertDialogFooter>
          <AlertDialogAction
            onClick={onClose}
            className="bg-secondary-600 hover:bg-secondary-700 w-full sm:w-auto"
          >
            확인
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
