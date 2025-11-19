'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { DebouncedTextarea } from '@/components/ui/debounced-input';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import type { DailyPlan } from '@/types/monthly-plan';

interface DailyPlanDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: DailyPlan;
  onUpdate: (field: string, value: string) => void;
  isSaving?: boolean;
}

export default function DailyPlanDetailModal({
  isOpen,
  onClose,
  plan,
  onUpdate,
  isSaving = false,
}: DailyPlanDetailModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-sm max-h-[90vh] flex flex-col p-2 sm:p-3">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-sm sm:text-base font-semibold">
              📝 {plan.subject} - 상세 입력
            </DialogTitle>
            <AutoSaveIndicator isSaving={isSaving} />
          </div>
        </DialogHeader>

        <div className="space-y-2 py-2 overflow-y-auto flex-1">
          {/* 마인드스토리 */}
          <div className="space-y-1 sm:space-y-1.5">
            <Label htmlFor="selfStudyStory" className="text-[10px] sm:text-xs font-medium">
              SSS
            </Label>
            <DebouncedTextarea
              id="selfStudyStory"
              value={plan.selfStudyStory || ''}
              onChange={(value) => onUpdate('selfStudyStory', value)}
              placeholder="공부 내용 요약하여 정리하기"
              className="resize-none h-20 sm:h-24 overflow-hidden text-xs"
              debounceMs={2000}
            />
          </div>

          {/* 핵심 talk */}
          <div className="space-y-1 sm:space-y-1.5">
            <Label htmlFor="coreTalk" className="text-[10px] sm:text-xs font-medium">
              핵심 talk
            </Label>
            <DebouncedTextarea
              id="coreTalk"
              value={plan.coreTalk || ''}
              onChange={(value) => onUpdate('coreTalk', value)}
              placeholder="핵심 talk 입력"
              className="resize-none h-40 sm:h-48 overflow-hidden text-xs"
              debounceMs={2000}
            />
          </div>

          {/* 메타인지 학습회고 */}
          <div className="space-y-1 sm:space-y-1.5">
            <Label htmlFor="reflection" className="text-[10px] sm:text-xs font-medium">
              메타인지 성찰
            </Label>
            <DebouncedTextarea
              id="reflection"
              value={plan.reflection || ''}
              onChange={(value) => onUpdate('reflection', value)}
              placeholder="공부하면서 느낌, 다짐, 각오 등을 입력하세요."
              className="resize-none h-20 sm:h-24 overflow-hidden text-xs"
              debounceMs={2000}
            />
          </div>
        </div>

        <DialogFooter className="pt-0 mt-0">
          <Button variant="outline" onClick={onClose} className="w-full">
            닫기
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
