'use client';

import { TimePickerInput } from '@/components/ui/time-picker-input';
import { useRef } from 'react';

/**
 * 시간 선택 컴포넌트 Props
 */
interface HoursTimePickerProps {
	date: Date | null | undefined;
	setDate: (date: Date | null | undefined) => void;
}

/**
 * 시간:분 선택 컴포넌트
 *
 * TimePickerInput을 사용하여 시간과 분을 입력받는 재사용 가능한 컴포넌트
 *
 * @example
 * <HoursTimePicker
 *   date={expectedHours}
 *   setDate={(newDate) => onUpdate({ expectedHours: newDate })}
 * />
 */
export default function HoursTimePicker({ date, setDate }: HoursTimePickerProps) {
	const minuteRef = useRef<HTMLInputElement>(null);
	const hourRef = useRef<HTMLInputElement>(null);

	return (
		<div className="flex items-center gap-2">
			<TimePickerInput
				picker="hours"
				date={date || undefined}
				setDate={setDate}
				ref={hourRef}
				onRightFocus={() => minuteRef.current?.focus()}
			/>
			<span className="text-sm">:</span>
			<TimePickerInput
				picker="minutes"
				date={date || undefined}
				setDate={setDate}
				ref={minuteRef}
				onLeftFocus={() => hourRef.current?.focus()}
			/>
		</div>
	);
}
