'use client';

import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ActivityCategory {
  id: string;
  label: string;
  activities: string[];
}

interface ActivityComboboxProps {
  categories: ActivityCategory[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export default function ActivityCombobox({
  categories,
  value,
  onChange,
  placeholder = "활동 선택",
  className
}: ActivityComboboxProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');

  // 카테고리별 고유 영역 보장 - 각 활동은 하나의 카테고리에만 속함
  const processedCategories = useMemo(() => {
    const usedActivities = new Set<string>();
    const processed: ActivityCategory[] = [];

    // 카테고리 순서대로 처리하여 먼저 나온 카테고리가 우선권을 가짐
    categories.forEach(category => {
      const uniqueActivities = category.activities.filter((activity, index, arr) => {
        const normalizedActivity = activity.toLowerCase().trim();

        // 같은 카테고리 내 중복 제거
        const isFirstInCategory = arr.findIndex(a =>
          a.toLowerCase().trim() === normalizedActivity
        ) === index;

        // 다른 카테고리에서 이미 사용된 활동은 제외
        const notUsedBefore = !usedActivities.has(normalizedActivity);

        if (isFirstInCategory && notUsedBefore) {
          usedActivities.add(normalizedActivity);
          return true;
        }

        return false;
      });

      if (uniqueActivities.length > 0) {
        processed.push({
          ...category,
          activities: uniqueActivities
        });
      }
    });

    return processed;
  }, [categories]);

  // 모든 활동을 플랫하게 만들어서 검색용 리스트 생성
  const allActivities = useMemo(() => {
    const activities: Array<{ value: string; label: string; category: string }> = [];

    processedCategories.forEach(category => {
      category.activities.forEach(activity => {
        activities.push({
          value: activity,
          label: activity,
          category: category.label
        });
      });
    });

    return activities;
  }, [processedCategories]);

  // 검색 필터링된 활동 목록
  const filteredActivities = useMemo(() => {
    if (!searchValue.trim()) return allActivities;

    return allActivities.filter(activity =>
      activity.label.toLowerCase().includes(searchValue.toLowerCase()) ||
      activity.category.toLowerCase().includes(searchValue.toLowerCase())
    );
  }, [allActivities, searchValue]);

  // 카테고리별로 그룹화된 필터링된 활동들
  const groupedFilteredActivities = useMemo(() => {
    const grouped: Record<string, Array<{ value: string; label: string; category: string }>> = {};

    filteredActivities.forEach(activity => {
      if (!grouped[activity.category]) {
        grouped[activity.category] = [];
      }
      grouped[activity.category]?.push(activity);
    });

    return grouped;
  }, [filteredActivities]);

  const selectedActivity = allActivities.find(activity => activity.value === value);

  const handleSelect = (selectedValue: string) => {
    onChange(selectedValue);
    setOpen(false);
    setSearchValue('');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between", className)}
        >
          <span className="truncate">
            {selectedActivity ? selectedActivity.label : (value || placeholder)}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <div className="flex items-center border-b p-2">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder="활동 검색..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        <div className="max-h-60 overflow-y-auto">
          {Object.keys(groupedFilteredActivities).length === 0 && searchValue.trim() ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              검색 결과가 없습니다.
            </div>
          ) : (
            <>
              {/* 기존 활동 목록 */}
              {Object.entries(groupedFilteredActivities).map(([category, activities]) => (
                <div key={category}>
                  <div className="sticky top-0 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600 border-b">
                    {category}
                  </div>
                  {activities.map((activity) => (
                    <div
                      key={activity.value}
                      className={cn(
                        "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                        value === activity.value && "bg-accent text-accent-foreground"
                      )}
                      onClick={() => handleSelect(activity.value)}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          value === activity.value ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <span className="truncate">{activity.label}</span>
                    </div>
                  ))}
                </div>
              ))}

              {/* 직접 입력 옵션 */}
              {!searchValue.trim() && (
                <div>
                  <div className="sticky top-0 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600 border-b">
                    기타
                  </div>
                  <div
                    className={cn(
                      "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground",
                      value === 'custom' && "bg-accent text-accent-foreground"
                    )}
                    onClick={() => handleSelect('custom')}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === 'custom' ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate">직접 입력</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}