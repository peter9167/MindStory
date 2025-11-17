'use client';

import React from 'react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { ActivityCategory } from '@/lib/constants/activity-categories';

interface ActivityComboboxProps {
  categories: ActivityCategory[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

// 활동명을 8글자로 자르고 ... 추가
function truncateActivity(text: string, maxLength = 8): string {
  if (!text) return text;
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

export default function ActivityCombobox({
  categories,
  value,
  onChange,
  placeholder = "활동 선택",
  className,
  disabled = false
}: ActivityComboboxProps) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className={cn(
        'justify-center text-center border-gray-700',
        'focus-visible:ring-0',
        'data-[placeholder]:text-gray-500',
        'data-[placeholder]:text-xs',
        className
      )}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-[300px]">
        {/* 카테고리별 그룹핑 */}
        {categories.map((category) => {
          // 카테고리별 색상 결정
          const categoryStyle =
            category.id === 'fixed'
              ? 'text-secondary-700 bg-secondary-50 border-b border-secondary-100'
              : category.id === 'netStudy'
              ? 'text-purple-700 bg-purple-50 border-b border-purple-100'
              : category.id === 'available'
              ? 'text-primary-700 bg-primary-50 border-b border-primary-100'
              : 'text-gray-700 bg-gray-50 border-b border-gray-100';  // 기타

          return (
            <SelectGroup key={category.id}>
              <SelectLabel className={cn('px-3 py-2 text-xs font-semibold', categoryStyle)}>
                {category.label}
              </SelectLabel>
              {category.activities.map((activity) => (
                <SelectItem
                  key={`${category.id}-${activity}`}
                  value={activity === '직접 입력' ? 'custom' : activity}
                  title={activity}  // Tooltip으로 전체 내용 표시
                  className="px-3 py-2"
                >
                  {truncateActivity(activity, 8)}
                </SelectItem>
              ))}
            </SelectGroup>
          );
        })}
      </SelectContent>
    </Select>
  );
}