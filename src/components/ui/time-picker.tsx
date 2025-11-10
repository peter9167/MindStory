'use client';

import * as React from 'react';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';

export interface TimePickerProps {
	value?: number | null; // 총 분 단위
	onChange?: (value: number | null) => void;
	minuteStep?: number;
	placeholder?: string;
	className?: string;
}

export function TimePicker({
	value,
	onChange,
	minuteStep = 5,
	placeholder = '시간 선택',
	className,
}: TimePickerProps) {
	const [open, setOpen] = React.useState(false);

	const hours = value !== null && value !== undefined ? Math.floor(value / 60) : null;
	const minutes = value !== null && value !== undefined ? value % 60 : null;

	const hourOptions = Array.from({ length: 24 }, (_, i) => i);
	const minuteOptions = Array.from({ length: 60 / minuteStep }, (_, i) => i * minuteStep);

	const handleHourSelect = (hour: number) => {
		const newMinutes = minutes ?? 0;
		const totalMinutes = hour * 60 + newMinutes;
		onChange?.(totalMinutes);
	};

	const handleMinuteSelect = (minute: number) => {
		const newHours = hours ?? 0;
		const totalMinutes = newHours * 60 + minute;
		onChange?.(totalMinutes);
		setOpen(false);
	};

	const displayValue =
		hours !== null && minutes !== null
			? `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
			: placeholder;

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					className={cn(
						'justify-center font-normal h-9 w-auto',
						!value && 'text-muted-foreground',
						className
					)}
				>
					<Clock className="mr-2 h-4 w-4" />
					{displayValue}
				</Button>
			</PopoverTrigger>
			<PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
				<div className="flex w-full">
					{/* 시간 선택 */}
					<div className="flex flex-col w-1/2 border-r">
						<div className="px-3 py-2 text-sm font-semibold border-b text-center">시</div>
						<ScrollArea className="h-[200px]">
							<div className="p-1">
								{hourOptions.map((hour) => (
									<button
										key={hour}
										onClick={() => handleHourSelect(hour)}
										className={cn(
											'w-full px-3 py-1.5 text-sm rounded-sm text-center transition-colors duration-150',
											'hover:bg-primary-100',
											hours === hour && 'bg-primary text-primary-foreground hover:bg-primary'
										)}
									>
										{hour.toString().padStart(2, '0')}
									</button>
								))}
							</div>
						</ScrollArea>
					</div>

					{/* 분 선택 */}
					<div className="flex flex-col w-1/2">
						<div className="px-3 py-2 text-sm font-semibold border-b text-center">분</div>
						<ScrollArea className="h-[200px]">
							<div className="p-1">
								{minuteOptions.map((minute) => (
									<button
										key={minute}
										onClick={() => handleMinuteSelect(minute)}
										className={cn(
											'w-full px-3 py-1.5 text-sm rounded-sm text-center transition-colors duration-150',
											'hover:bg-primary-100',
											minutes === minute && 'bg-primary text-primary-foreground hover:bg-primary'
										)}
									>
										{minute.toString().padStart(2, '0')}
									</button>
								))}
							</div>
						</ScrollArea>
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}
