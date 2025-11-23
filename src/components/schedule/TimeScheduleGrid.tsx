'use client';

import React, { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2 } from 'lucide-react';
import { 
  TimeSlot, 
  DAYS_OF_WEEK, 
  TIME_SLOTS, 
  ACTIVITY_CATEGORIES,
  DayOfWeek,
  TimeSlotValue 
} from '@/types/schedule';

interface TimeScheduleGridProps {
  timeSlots: TimeSlot[];
  onTimeSlotClick: (day: DayOfWeek, time: TimeSlotValue) => void;
  onTimeSlotEdit: (timeSlot: TimeSlot) => void;
  onTimeSlotDelete: (timeSlotId: string) => void;
}

export function TimeScheduleGrid({ 
  timeSlots, 
  onTimeSlotClick, 
  onTimeSlotEdit, 
  onTimeSlotDelete 
}: TimeScheduleGridProps) {
  const [selectedSlot, setSelectedSlot] = useState<{ day: DayOfWeek; time: TimeSlotValue } | null>(null);

  const getTimeSlotForCell = useCallback((day: DayOfWeek, time: TimeSlotValue) => {
    return timeSlots.find(slot => 
      slot.day === day && 
      slot.startTime === time
    );
  }, [timeSlots]);

  const getCategoryColor = useCallback((category: string) => {
    const categoryData = ACTIVITY_CATEGORIES.find(cat => cat.id === category);
    return categoryData?.color || 'rgb(107 114 128)';
  }, []);

  const handleCellClick = useCallback((day: DayOfWeek, time: TimeSlotValue) => {
    const existingSlot = getTimeSlotForCell(day, time);
    if (existingSlot) {
      onTimeSlotEdit(existingSlot);
    } else {
      setSelectedSlot({ day, time });
      onTimeSlotClick(day, time);
    }
  }, [getTimeSlotForCell, onTimeSlotClick, onTimeSlotEdit]);

  const handleDeleteSlot = useCallback((e: React.MouseEvent, timeSlotId: string) => {
    e.stopPropagation();
    onTimeSlotDelete(timeSlotId);
  }, [onTimeSlotDelete]);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>고정 시간 관리</span>
          <div className="text-sm font-normal text-muted-foreground">
            클릭하여 활동을 추가하거나 편집하세요
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            {/* Header */}
            <div className="grid grid-cols-8 border-b">
              <div className="p-3 bg-muted/30 font-semibold text-center border-r">
                시간
              </div>
              {DAYS_OF_WEEK.map((day) => (
                <div 
                  key={day.key} 
                  className="p-3 bg-muted/30 font-semibold text-center border-r last:border-r-0"
                >
                  <div className="text-sm">{day.label}</div>
                  <div className="text-xs text-muted-foreground">{day.fullLabel}</div>
                </div>
              ))}
            </div>

            {/* Time rows */}
            {TIME_SLOTS.map((time) => (
              <div key={time} className="grid grid-cols-8 border-b last:border-b-0">
                <div className="p-3 bg-muted/10 font-medium text-sm text-center border-r flex items-center justify-center">
                  {time}
                </div>
                {DAYS_OF_WEEK.map((day) => {
                  const timeSlot = getTimeSlotForCell(day.key, time);
                  const isSelected = selectedSlot?.day === day.key && selectedSlot?.time === time;
                  
                  return (
                    <div
                      key={`${day.key}-${time}`}
                      className={cn(
                        "relative p-2 border-r last:border-r-0 min-h-[60px] cursor-pointer transition-colors hover:bg-muted/30",
                        isSelected && "bg-blue-50 ring-2 ring-blue-200",
                        timeSlot && "bg-opacity-10"
                      )}
                      style={{
                        backgroundColor: timeSlot 
                          ? `${getCategoryColor(timeSlot.category)}20` 
                          : undefined
                      }}
                      onClick={() => handleCellClick(day.key, time)}
                    >
                      {timeSlot ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <Badge 
                              variant="secondary" 
                              className="text-xs px-1 py-0"
                              style={{
                                backgroundColor: getCategoryColor(timeSlot.category),
                                color: 'white'
                              }}
                            >
                              {ACTIVITY_CATEGORIES.find(cat => cat.id === timeSlot.category)?.name}
                            </Badge>
                            <Button
                              size="sm"
                              className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100 bg-secondary-600 hover:bg-secondary-700"
                              onClick={(e) => {
                            if (!confirm('해당 시간표를 삭제하시겠습니까?')) return;
                            handleDeleteSlot(e, timeSlot.id);
                          }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="text-xs font-medium line-clamp-2">
                            {timeSlot.activity}
                          </div>
                          {timeSlot.description && (
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {timeSlot.description}
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground">
                            {timeSlot.startTime} - {timeSlot.endTime}
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full opacity-0 hover:opacity-100 transition-opacity">
                          <Plus className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="p-4 border-t bg-muted/10">
          <div className="text-sm font-medium mb-2">활동 카테고리</div>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_CATEGORIES.map((category) => (
              <Badge
                key={category.id}
                variant="secondary"
                className="text-xs"
                style={{
                  backgroundColor: category.color,
                  color: 'white'
                }}
              >
                {category.name}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}