'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Clock, Save, X } from 'lucide-react';
import { 
  TimeSlot, 
  ACTIVITY_CATEGORIES, 
  DAYS_OF_WEEK, 
  TIME_SLOTS,
  DayOfWeek,
  TimeSlotValue,
  ActivityCategoryId
} from '@/types/schedule';

interface TimeSlotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (timeSlot: Omit<TimeSlot, 'id'>) => void;
  editingSlot?: TimeSlot | null;
  initialDay?: DayOfWeek;
  initialTime?: TimeSlotValue;
}

export function TimeSlotModal({ 
  isOpen, 
  onClose, 
  onSave, 
  editingSlot,
  initialDay,
  initialTime 
}: TimeSlotModalProps) {
  const [formData, setFormData] = useState({
    day: '',
    startTime: '',
    endTime: '',
    activity: '',
    category: '' as ActivityCategoryId,
    description: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (editingSlot) {
      setFormData({
        day: editingSlot.day,
        startTime: editingSlot.startTime,
        endTime: editingSlot.endTime,
        activity: editingSlot.activity,
        category: editingSlot.category as ActivityCategoryId,
        description: editingSlot.description || ''
      });
    } else if (initialDay && initialTime) {
      const timeIndex = TIME_SLOTS.indexOf(initialTime);
      const endTime = TIME_SLOTS[timeIndex + 1] || initialTime;
      
      setFormData({
        day: initialDay,
        startTime: initialTime,
        endTime: endTime,
        activity: '',
        category: 'study' as ActivityCategoryId,
        description: ''
      });
    } else {
      setFormData({
        day: 'monday',
        startTime: '09:00',
        endTime: '10:00',
        activity: '',
        category: 'study' as ActivityCategoryId,
        description: ''
      });
    }
    setErrors({});
  }, [editingSlot, initialDay, initialTime, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.activity.trim()) {
      newErrors.activity = '활동명을 입력해주세요.';
    }

    if (!formData.day) {
      newErrors.day = '요일을 선택해주세요.';
    }

    if (!formData.startTime) {
      newErrors.startTime = '시작 시간을 선택해주세요.';
    }

    if (!formData.endTime) {
      newErrors.endTime = '종료 시간을 선택해주세요.';
    }

    if (formData.startTime && formData.endTime) {
      const startIndex = TIME_SLOTS.indexOf(formData.startTime as TimeSlotValue);
      const endIndex = TIME_SLOTS.indexOf(formData.endTime as TimeSlotValue);
      
      if (startIndex >= endIndex) {
        newErrors.endTime = '종료 시간은 시작 시간보다 늦어야 합니다.';
      }
    }

    if (!formData.category) {
      newErrors.category = '카테고리를 선택해주세요.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) return;

    onSave({
      day: formData.day,
      startTime: formData.startTime,
      endTime: formData.endTime,
      activity: formData.activity.trim(),
      category: formData.category,
      description: formData.description.trim() || undefined
    });

    onClose();
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const selectedCategory = ACTIVITY_CATEGORIES.find(cat => cat.id === formData.category);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            {editingSlot ? '활동 편집' : '활동 추가'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 활동명 */}
          <div className="space-y-2">
            <Label htmlFor="activity">활동명 *</Label>
            <Input
              id="activity"
              value={formData.activity}
              onChange={(e) => handleInputChange('activity', e.target.value)}
              placeholder="예: 수학 공부, 영어 회화, 운동 등"
              className={errors.activity ? 'border-destructive' : ''}
            />
            {errors.activity && (
              <p className="text-sm text-destructive">{errors.activity}</p>
            )}
          </div>

          {/* 요일과 시간 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>요일 *</Label>
              <Select value={formData.day} onValueChange={(value) => handleInputChange('day', value)}>
                <SelectTrigger className={errors.day ? 'border-destructive' : ''}>
                  <SelectValue placeholder="요일 선택" />
                </SelectTrigger>
                <SelectContent>
                  {DAYS_OF_WEEK.map((day) => (
                    <SelectItem key={day.key} value={day.key}>
                      {day.fullLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.day && (
                <p className="text-sm text-destructive">{errors.day}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>시작 시간 *</Label>
              <Select value={formData.startTime} onValueChange={(value) => handleInputChange('startTime', value)}>
                <SelectTrigger className={errors.startTime ? 'border-destructive' : ''}>
                  <SelectValue placeholder="시작" />
                </SelectTrigger>
                <SelectContent>
                  {TIME_SLOTS.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.startTime && (
                <p className="text-sm text-destructive">{errors.startTime}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>종료 시간 *</Label>
              <Select value={formData.endTime} onValueChange={(value) => handleInputChange('endTime', value)}>
                <SelectTrigger className={errors.endTime ? 'border-destructive' : ''}>
                  <SelectValue placeholder="종료" />
                </SelectTrigger>
                <SelectContent>
                  {TIME_SLOTS.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.endTime && (
                <p className="text-sm text-destructive">{errors.endTime}</p>
              )}
            </div>
          </div>

          {/* 카테고리 */}
          <div className="space-y-2">
            <Label>카테고리 *</Label>
            <Select value={formData.category} onValueChange={(value: ActivityCategoryId) => handleInputChange('category', value)}>
              <SelectTrigger className={errors.category ? 'border-destructive' : ''}>
                <SelectValue placeholder="카테고리 선택" />
              </SelectTrigger>
              <SelectContent>
                {ACTIVITY_CATEGORIES.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-destructive">{errors.category}</p>
            )}
            {selectedCategory && (
              <Badge 
                variant="secondary"
                style={{ 
                  backgroundColor: selectedCategory.color,
                  color: 'white'
                }}
              >
                {selectedCategory.name}
              </Badge>
            )}
          </div>

          {/* 설명 */}
          <div className="space-y-2">
            <Label htmlFor="description">설명 (선택)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="활동에 대한 추가 설명을 입력하세요..."
              className="min-h-[80px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            <X className="w-4 h-4 mr-2" />
            취소
          </Button>
          <Button onClick={handleSave}>
            <Save className="w-4 h-4 mr-2" />
            {editingSlot ? '수정' : '추가'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}