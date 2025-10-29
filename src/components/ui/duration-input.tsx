'use client';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface DurationInputProps {
  value: number | null; // 총 분 수
  onChange: (minutes: number | null) => void;
  className?: string;
  placeholder?: string;
}

/**
 * Duration 입력 컴포넌트
 *
 * 시간과 분을 입력받아 총 분 수로 변환합니다.
 *
 * @example
 * <DurationInput
 *   value={allocatedDuration} // 330 (5시간 30분)
 *   onChange={(minutes) => onUpdate({ allocatedDuration: minutes })}
 * />
 */
export function DurationInput({
  value,
  onChange,
  className,
  placeholder = '학습 시간'
}: DurationInputProps) {
  // 총 분 수를 시간과 분으로 분해
  const hours = value !== null ? Math.floor(value / 60) : 0;
  const minutes = value !== null ? value % 60 : 0;

  // 시간 변경 핸들러
  const handleHoursChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newHours = parseInt(e.target.value) || 0;
    const totalMinutes = newHours * 60 + minutes;
    onChange(totalMinutes > 0 ? totalMinutes : null);
  };

  // 분 변경 핸들러
  const handleMinutesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let newMinutes = parseInt(e.target.value) || 0;

    // 60분 이상 입력 시 시간으로 자동 변환
    if (newMinutes >= 60) {
      const extraHours = Math.floor(newMinutes / 60);
      newMinutes = newMinutes % 60;
      const newHours = hours + extraHours;
      const totalMinutes = newHours * 60 + newMinutes;
      onChange(totalMinutes > 0 ? totalMinutes : null);
      return;
    }

    const totalMinutes = hours * 60 + newMinutes;
    onChange(totalMinutes > 0 ? totalMinutes : null);
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex items-center gap-1">
        <Input
          type="number"
          min="0"
          max="23"
          value={hours}
          onChange={handleHoursChange}
          className="w-16 text-center"
          placeholder="0"
        />
        <span className="text-sm text-muted-foreground">시간</span>
      </div>

      <div className="flex items-center gap-1">
        <Input
          type="number"
          min="0"
          max="59"
          value={minutes}
          onChange={handleMinutesChange}
          className="w-16 text-center"
          placeholder="0"
        />
        <span className="text-sm text-muted-foreground">분</span>
      </div>
    </div>
  );
}
