import React from 'react';
import { Calendar, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import DatePicker from '@/components/ui/date-picker';
import { formatDateToString } from '../utils/monthlyPlanning.utils';
import { MonthlyPlanEvent, LearningAttitude, SubjectContent } from '../types/monthlyPlanning.types';

interface EventEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  selectedEvent: MonthlyPlanEvent | null;
  eventTitle: string;
  setEventTitle: (title: string) => void;
  eventDescription: string;
  setEventDescription: (desc: string) => void;
  eventDate: string;
  setEventDate: (date: string) => void;
  planType: 'weekly' | 'daily';
  setPlanType: (type: 'weekly' | 'daily') => void;
  startDate?: Date;
  setStartDate: (date: Date | undefined) => void;
  endDate?: Date;
  setEndDate: (date: Date | undefined) => void;
  isCheckMode: boolean;
  // 일일 학습 계획 관련
  learningAttitude: LearningAttitude;
  setLearningAttitude: (attitude: LearningAttitude) => void;
  subjectContents: SubjectContent[];
  setSubjectContents: (contents: SubjectContent[]) => void;
  metaInfo: string;
  setMetaInfo: (info: string) => void;
  onOpenTimeModal: (attitude: keyof LearningAttitude, type: 'startTime' | 'endTime') => void;
}

export default function EventEditModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  selectedEvent,
  eventTitle,
  setEventTitle,
  eventDescription,
  setEventDescription,
  eventDate,
  setEventDate,
  planType,
  setPlanType,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  isCheckMode,
  learningAttitude,
  setLearningAttitude,
  subjectContents,
  setSubjectContents,
  metaInfo,
  setMetaInfo,
  onOpenTimeModal
}: EventEditModalProps) {
  
  const getModalTitle = () => {
    if (selectedEvent?.id.startsWith('table-event-')) {
      return '주차별 계획 편집';
    } else if ((selectedEvent?.id.startsWith('weekly-plan-') || 
                selectedEvent?.extendedProps?.isWeeklyPlan || 
                selectedEvent?.description?.includes('주차 계획')) && 
               planType === 'weekly') {
      return '주차별 계획 편집';
    } else if ((selectedEvent?.dailyPlan || 
                selectedEvent?.description === '일일 학습 계획' || 
                selectedEvent?.id.startsWith('daily-plan-')) && 
               planType === 'daily') {
      return '일일 학습 계획 편집';
    } else if (selectedEvent) {
      return '추가 계획 편집';
    } else {
      return '새 계획 추가';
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${iconBgClass} text-white`}>
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <span>{getModalTitle()}</span>
              <p className="text-sm text-gray-500 font-normal">
                {getModalTitle().includes('주차별') ? 
                  (selectedEvent ? '연결된 모든 주차의 계획이 함께 수정됩니다' : '날짜 범위를 선택하여 주차별 계획을 만듭니다') :
                  getModalTitle().includes('일일') ? '일일 학습 계획을 수정합니다' :
                  selectedEvent ? '별도로 추가한 계획을 수정합니다' : '새로운 계획을 추가합니다'}
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* 계획 유형 선택 (새 계획 추가시에만) */}
          {!selectedEvent && (
            <div>
              <Label htmlFor="plan-type">계획 유형</Label>
              <Select value={planType} onValueChange={(value: 'weekly' | 'daily') => setPlanType(value)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="계획 유형을 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">
                    <div className="flex items-center space-x-2">
                      <span className="inline-block w-3 h-3 bg-emerald-300 rounded" />
                      <span>주차별 계획</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="daily">
                    <div className="flex items-center space-x-2">
                      <span className="inline-block w-3 h-3 bg-blue-500 rounded" />
                      <span>일일 학습 계획</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* 날짜 입력 */}
          <div>
            <Label className="flex items-center space-x-2 mb-2">
              <Calendar className="h-4 w-4 text-blue-600" />
              <span>{planType === 'weekly' ? '계획 기간' : '계획 날짜'}</span>
            </Label>
            
            {planType === 'weekly' ? (
              selectedEvent && selectedEvent.id.startsWith('weekly-plan-') ? (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <div className="text-emerald-700">
                    <p className="font-medium">
                      📅 {startDate ? formatDateToString(startDate) : '설정되지 않음'} ~ 
                         {endDate ? formatDateToString(endDate) : '설정되지 않음'}
                    </p>
                    <p className="text-xs mt-1 text-emerald-600">
                      ※ 주차별 계획의 날짜 범위는 편집할 수 없습니다.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <DatePicker
                      value={startDate ? formatDateToString(startDate) : undefined}
                      onChange={(dateStr) => setStartDate(dateStr ? new Date(dateStr) : undefined)}
                      placeholder="시작 날짜"
                    />
                    <DatePicker
                      value={endDate ? formatDateToString(endDate) : undefined}
                      onChange={(dateStr) => setEndDate(dateStr ? new Date(dateStr) : undefined)}
                      placeholder="종료 날짜"
                      minDate={startDate || undefined}
                    />
                  </div>
                </div>
              )
            ) : (
              <DatePicker
                value={eventDate || undefined}
                onChange={setEventDate}
                placeholder="날짜를 선택하세요"
              />
            )}
          </div>

          {/* 주차별 계획 또는 기타 계획 입력 */}
          {planType === 'weekly' || (!selectedEvent || !selectedEvent.dailyPlan) ? (
            <>
              <div>
                <Label htmlFor="event-title">제목</Label>
                <Input
                  id="event-title"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="계획 제목을 입력하세요"
                  className="mt-1"
                />
              </div>
              
              {!isCheckMode && (
                <div>
                  <Label htmlFor="event-description">설명</Label>
                  <Textarea
                    id="event-description"
                    value={eventDescription}
                    onChange={(e) => setEventDescription(e.target.value)}
                    placeholder="구체적인 계획 내용을 입력하세요"
                    className="mt-1 min-h-[80px] resize-none"
                  />
                </div>
              )}
            </>
          ) : null}

          {/* 일일 학습 계획 상세 입력 */}
          {planType === 'daily' && (
            <div className="space-y-4">
              {/* 학습태도 섹션 */}
              <div className="border rounded-lg p-4">
                <Label className="text-base font-semibold mb-4 block">학습태도</Label>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { key: 'preview' as keyof LearningAttitude, label: '예습', color: 'bg-blue-50 border-blue-200 text-blue-800' },
                    { key: 'note' as keyof LearningAttitude, label: '필기', color: 'bg-green-50 border-green-200 text-green-800' },
                    { key: 'review' as keyof LearningAttitude, label: '복습', color: 'bg-purple-50 border-purple-200 text-purple-800' },
                    { key: 'understand' as keyof LearningAttitude, label: '이해', color: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
                    { key: 'remember' as keyof LearningAttitude, label: '기억', color: 'bg-pink-50 border-pink-200 text-pink-800' },
                    { key: 'media' as keyof LearningAttitude, label: '미디어', color: 'bg-indigo-50 border-indigo-200 text-indigo-800' },
                  ].map(({ key, label, color }) => (
                    <div key={key} className={`p-4 rounded-lg border-2 ${color} transition-all duration-200 hover:shadow-md`}>
                      <div className="flex items-center justify-between mb-3">
                        <label className="flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={learningAttitude[key].checked}
                            onChange={(e) => setLearningAttitude({
                              ...learningAttitude,
                              [key]: { ...learningAttitude[key], checked: e.target.checked }
                            })}
                            className="mr-2 h-4 w-4"
                          />
                          <span className="font-medium">{label}</span>
                        </label>
                      </div>
                      
                      {learningAttitude[key].checked && (
                        <div className="space-y-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start"
                            onClick={() => onOpenTimeModal(key, 'startTime')}
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            <span className="text-xs">
                              {learningAttitude[key].startTime || '시작 시간'}
                            </span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full justify-start"
                            onClick={() => onOpenTimeModal(key, 'endTime')}
                          >
                            <Clock className="h-3 w-3 mr-1" />
                            <span className="text-xs">
                              {learningAttitude[key].endTime || '종료 시간'}
                            </span>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 과목별 학습 내용 */}
              <div className="border rounded-lg p-4">
                <Label className="text-base font-semibold mb-4 block">과목별 학습내용</Label>
                {subjectContents.map((item, index) => (
                  <div key={item.id} className="flex gap-2 mb-2">
                    <Input
                      placeholder="과목명"
                      value={item.subject}
                      onChange={(e) => {
                        const newContents = [...subjectContents];
                        newContents[index].subject = e.target.value;
                        setSubjectContents(newContents);
                      }}
                      className="w-1/3"
                    />
                    <Input
                      placeholder="학습 내용"
                      value={item.content}
                      onChange={(e) => {
                        const newContents = [...subjectContents];
                        newContents[index].content = e.target.value;
                        setSubjectContents(newContents);
                      }}
                      className="flex-1"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSubjectContents(subjectContents.filter((_, i) => i !== index));
                      }}
                    >
                      삭제
                    </Button>
                  </div>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSubjectContents([
                      ...subjectContents,
                      { id: `subject-${Date.now()}`, subject: '', content: '' }
                    ]);
                  }}
                  className="w-full mt-2"
                >
                  과목 추가
                </Button>
              </div>

              {/* Meta 정보 */}
              <div className="border rounded-lg p-4">
                <Label className="text-base font-semibold mb-2 block">Meta</Label>
                <Textarea
                  placeholder="소감 및 다짐을 입력하세요"
                  value={metaInfo}
                  onChange={(e) => setMetaInfo(e.target.value)}
                  className="min-h-[80px] resize-none"
                />
              </div>
            </div>
          )}

          {/* 액션 버튼 */}
          <div className="flex justify-between pt-4 border-t">
            <div>
              {selectedEvent && (
                <Button onClick={onDelete} className="bg-secondary-600 hover:bg-secondary-700">
                  삭제
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button onClick={onClose} variant="outline">
                취소
              </Button>
              <Button
                onClick={onSave}
                className={
                  selectedEvent?.id.startsWith('table-event-') || 
                  selectedEvent?.extendedProps?.isWeeklyPlan || 
                  planType === 'weekly'
                    ? "bg-emerald-500 hover:bg-emerald-600"
                    : "bg-blue-600 hover:bg-blue-700"
                }
              >
                저장
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}