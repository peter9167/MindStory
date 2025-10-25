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
import { Textarea } from '@/components/ui/textarea';
import type { DailyPlan } from '@/types/monthly-plan';

interface DailyPlanDetailModalProps {
	isOpen: boolean;
	onClose: () => void;
	plan: DailyPlan;
	onUpdate: (field: string, value: string) => void;
}

export default function DailyPlanDetailModal({
	isOpen,
	onClose,
	plan,
	onUpdate,
}: DailyPlanDetailModalProps) {
	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="text-lg font-semibold">
						📝 {plan.subject} - 상세 입력
					</DialogTitle>
				</DialogHeader>

				<div className="space-y-4 py-4">
					{/* 마인드스토리 */}
					<div className="space-y-2">
						<Label htmlFor="selfStudyStory" className="text-sm font-medium">
							마인드스토리
						</Label>
						<Textarea
							id="selfStudyStory"
							value={plan.selfStudyStory || ''}
							onChange={(e) => onUpdate('selfStudyStory', e.target.value)}
							placeholder="마인드스토리를 입력하세요..."
							rows={4}
							className="resize-none"
						/>
					</div>

					{/* 핵심 talk */}
					<div className="space-y-2">
						<Label htmlFor="coreTalk" className="text-sm font-medium">
							핵심 talk
						</Label>
						<Textarea
							id="coreTalk"
							value={plan.coreTalk || ''}
							onChange={(e) => onUpdate('coreTalk', e.target.value)}
							placeholder="핵심 talk를 입력하세요..."
							rows={4}
							className="resize-none"
						/>
					</div>

					{/* 메타 */}
					<div className="space-y-2">
						<Label htmlFor="meta" className="text-sm font-medium">
							메타
						</Label>
						<Textarea
							id="meta"
							value={plan.meta || ''}
							onChange={(e) => onUpdate('meta', e.target.value)}
							placeholder="메타 정보를 입력하세요..."
							rows={4}
							className="resize-none"
						/>
					</div>

					{/* 성찰 */}
					<div className="space-y-2">
						<Label htmlFor="reflection" className="text-sm font-medium">
							성찰
						</Label>
						<Textarea
							id="reflection"
							value={plan.reflection || ''}
							onChange={(e) => onUpdate('reflection', e.target.value)}
							placeholder="성찰 내용을 입력하세요..."
							rows={4}
							className="resize-none"
						/>
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={onClose}>
						닫기
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
