import React from 'react';
import { Calendar, Clock, CheckCircle, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MonthlyPlanEvent, DailyStudyPlan } from '../types/monthlyPlanning.types';

interface EventDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  event: MonthlyPlanEvent | null;
  onToggleComplete?: () => void;
}

export default function EventDetailModal({
  isOpen,
  onClose,
  onEdit,
  onDelete,
  event,
  onToggleComplete
}: EventDetailModalProps) {
  
  if (!event) return null;

  const getModalTitle = () => {
    if (event.id.startsWith('table-event-')) {
      return '주차별 계획';
    } else if (event.id.startsWith('weekly-plan-') || 
               event.extendedProps?.isWeeklyPlan || 
               event.description?.includes('주차 계획')) {
      return '주차별 계획';
    } else if (event.dailyPlan || 
               event.description === '일일 학습 계획' || 
               event.id.startsWith('daily-plan-')) {
      return '일일 학습 계획';
    } else {
      return '추가 계획';
    }
  };

  const getModalIcon = () => {
    const title = getModalTitle();
    if (title.includes('주차별')) {
      return 'emerald';
    } else if (title.includes('일일')) {
      return 'blue';
    } else {
      return 'purple';
    }
  };

  const iconColor = getModalIcon();
  const iconBgClass = iconColor === 'emerald' ? 'bg-emerald-400' : 
                      iconColor === 'blue' ? 'bg-blue-500' : 'bg-purple-500';

  const renderDailyPlanDetails = (dailyPlan: DailyStudyPlan) => {
    return (
      <div className="space-y-4">
        {/* 학습태도 섹션 */}
        <div className="border rounded-lg p-4">
          <h4 className="font-semibold mb-3">학습태도</h4>
          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'preview' as keyof typeof dailyPlan.attitude, label: '예습', color: 'text-blue-600' },
              { key: 'note' as keyof typeof dailyPlan.attitude, label: '필기', color: 'text-green-600' },
              { key: 'review' as keyof typeof dailyPlan.attitude, label: '복습', color: 'text-purple-600' },
              { key: 'understand' as keyof typeof dailyPlan.attitude, label: '이해', color: 'text-yellow-600' },
              { key: 'remember' as keyof typeof dailyPlan.attitude, label: '기억', color: 'text-pink-600' },
              { key: 'media' as keyof typeof dailyPlan.attitude, label: '미디어', color: 'text-indigo-600' },
            ].map(({ key, label, color }) => {
              const item = dailyPlan.attitude[key];
              if (!item.checked) return null;
              
              return (
                <div key={key} className="flex items-center space-x-2">
                  <CheckCircle className={`h-4 w-4 ${color}`} />
                  <span className="text-sm">
                    {label}: {item.startTime} - {item.endTime}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 과목별 학습내용 */}
        {dailyPlan.subjects && dailyPlan.subjects.length > 0 && (
          <div className="border rounded-lg p-4">
            <h4 className="font-semibold mb-3">과목별 학습내용</h4>
            <div className="space-y-2">
              {dailyPlan.subjects.map((subject, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <span className="font-medium text-sm">{subject.subject}:</span>
                  <span className="text-sm text-gray-600">{subject.content}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Meta 정보 */}
        {dailyPlan.meta && (
          <div className="border rounded-lg p-4">
            <h4 className="font-semibold mb-2">Meta</h4>
            <p className="text-sm text-gray-600">{dailyPlan.meta}</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${iconBgClass} text-white`}>
              <Calendar className="h-4 w-4" />
            </div>
            <span>{getModalTitle()}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* 날짜 정보 */}
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Calendar className="h-4 w-4" />
            <span>{event.date}</span>
          </div>

          {/* 제목 */}
          <div>
            <h3 className="font-semibold text-lg flex items-center gap-2">
              {event.title}
              {event.extendedProps?.completed && (
                <CheckCircle className="h-5 w-5 text-emerald-600" />
              )}
            </h3>
          </div>

          {/* 설명 또는 상세 내용 */}
          {event.description && !event.dailyPlan && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm whitespace-pre-wrap">{event.description}</p>
            </div>
          )}

          {/* 일일 학습 계획 상세 내용 */}
          {event.dailyPlan && renderDailyPlanDetails(event.dailyPlan)}

          {/* 주차별 계획 정보 */}
          {event.extendedProps?.planGroup && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
              <p className="text-sm text-emerald-700">
                {event.extendedProps.weekIndex}/{event.extendedProps.totalWeeks}주차 계획
              </p>
              {event.extendedProps.startDate && event.extendedProps.endDate && (
                <p className="text-xs text-emerald-600 mt-1">
                  기간: {event.extendedProps.startDate} ~ {event.extendedProps.endDate}
                </p>
              )}
            </div>
          )}

          {/* 액션 버튼 */}
          <div className="flex justify-between pt-4 border-t">
            <div className="flex gap-2">
              {onToggleComplete && event.id.startsWith('weekly-plan-') && (
                <Button
                  onClick={onToggleComplete}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  {event.extendedProps?.completed ? (
                    <>
                      <Circle className="h-4 w-4" />
                      <span>미완료로 변경</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4" />
                      <span>완료로 표시</span>
                    </>
                  )}
                </Button>
              )}
              <Button onClick={onDelete} className="bg-secondary-600 hover:bg-secondary-700">
                삭제
              </Button>
            </div>
            <div className="flex gap-2">
              <Button onClick={onClose} variant="outline">
                닫기
              </Button>
              <Button onClick={onEdit}>
                편집
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}