'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { DailyPlan } from '@/types/monthly-plan';

interface DailyPlanDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: DailyPlan;
  onSave: (updates: { selfStudyStory?: string; coreTalk?: string; reflection?: string }) => void;
}

export default function DailyPlanDetailModal({
  isOpen,
  onClose,
  plan,
  onSave,
}: DailyPlanDetailModalProps) {
  // 로컬 state로 입력값 관리
  const [selfStudyStory, setSelfStudyStory] = useState(plan.selfStudyStory || '');
  const [coreTalk, setCoreTalk] = useState(plan.coreTalk || '');
  const [reflection, setReflection] = useState(plan.reflection || '');

  // plan이 변경되면 로컬 state 업데이트
  useEffect(() => {
    setSelfStudyStory(plan.selfStudyStory || '');
    setCoreTalk(plan.coreTalk || '');
    setReflection(plan.reflection || '');
  }, [plan, isOpen]);

  // 저장 핸들러
  const handleSave = () => {
    onSave({
      selfStudyStory,
      coreTalk,
      reflection,
    });
    onClose();
  };

  // 취소 핸들러
  const handleCancel = () => {
    // 원래 값으로 되돌리기
    setSelfStudyStory(plan.selfStudyStory || '');
    setCoreTalk(plan.coreTalk || '');
    setReflection(plan.reflection || '');
    onClose();
  };
  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md max-h-[90vh] flex flex-col p-2 sm:p-3" showCloseButton={false}>
        <DialogHeader className="text-center">
          <DialogTitle className="text-base sm:text-lg font-semibold">
            📝 {plan.subject} - 상세 입력
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2.5 sm:space-y-3 py-2 overflow-y-auto flex-1">
          {/* SSS */}
          <div className="space-y-1.5">
            <Label htmlFor="selfStudyStory" className="text-xs sm:text-sm font-semibold text-gray-600">
              SSS
            </Label>
            <Textarea
              id="selfStudyStory"
              value={selfStudyStory}
              onChange={(e) => setSelfStudyStory(e.target.value)}
              placeholder="공부 내용 요약하여 정리하기"
              className="resize-none min-h-[100px] sm:min-h-[120px] text-xs sm:text-sm border-gray-700 focus-visible:ring-0"
            />
          </div>

          {/* 핵심 talk */}
          <div className="space-y-1.5">
            <Label htmlFor="coreTalk" className="text-xs sm:text-sm font-semibold text-gray-600">
              핵심 talk
            </Label>
            <Textarea
              id="coreTalk"
              value={coreTalk}
              onChange={(e) => setCoreTalk(e.target.value)}
              placeholder="핵심 talk 입력"
              className="resize-none min-h-[180px] sm:min-h-[220px] text-xs sm:text-sm border-gray-700 focus-visible:ring-0"
            />
          </div>

          {/* 메타인지 성찰 */}
          <div className="space-y-1.5">
            <Label htmlFor="reflection" className="text-xs sm:text-sm font-semibold text-gray-600">
              메타인지 성찰
            </Label>
            <Textarea
              id="reflection"
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="공부하면서 느낌, 다짐, 각오 등을 입력하세요."
              className="resize-none min-h-[100px] sm:min-h-[120px] text-xs sm:text-sm border-gray-700 focus-visible:ring-0"
            />
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-1 sm:gap-1.5">
          <Button variant="outline" onClick={handleCancel} className="w-full !h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm">
            취소
          </Button>
          <Button onClick={handleSave} className="w-full !h-7 !min-h-7 !max-h-7 sm:!h-8 sm:!min-h-8 sm:!max-h-8 text-xs sm:text-sm">
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
