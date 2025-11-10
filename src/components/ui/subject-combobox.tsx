'use client';

import React, { useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface SubjectComboboxProps {
  value: string;
  onChange: (value: string) => void;
  onSelectFromStudyPlan?: (subject: string) => void;
  studyPlanSubjects: string[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function SubjectCombobox({
  value,
  onChange,
  onSelectFromStudyPlan,
  studyPlanSubjects,
  placeholder = '과목명 입력',
  disabled = false,
  className,
}: SubjectComboboxProps) {
  const [open, setOpen] = useState(false);

  const handleSelectSubject = (subject: string) => {
    onChange(subject);
    if (onSelectFromStudyPlan) {
      onSelectFromStudyPlan(subject);
    }
    setOpen(false);
  };

  return (
    <div className={cn('relative flex items-center gap-1', className)}>
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="flex-1"
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="h-10 px-2 border-gray-700 focus-visible:ring-0"
          >
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0" align="start">
          {studyPlanSubjects.length > 0 ? (
            <div className="max-h-[300px] overflow-y-auto">
              <div className="px-3 py-2 text-xs font-semibold text-primary-700 bg-primary-50 border-b border-primary-100 sticky top-0">
                학습계획의 과목
              </div>
              <div className="p-1">
                {studyPlanSubjects.map((subject) => (
                  <button
                    key={subject}
                    onClick={() => handleSelectSubject(subject)}
                    className={cn(
                      'w-full text-left px-3 py-2 text-sm rounded hover:bg-primary-50 transition-colors flex items-center justify-between',
                      value === subject && 'bg-primary-50'
                    )}
                  >
                    <span>{subject}</span>
                    {value === subject && (
                      <Check className="h-4 w-4 text-primary-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="px-3 py-6 text-center text-sm text-gray-500">
              학습계획에 과목이 없습니다.
              <br />
              직접 입력해주세요.
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
