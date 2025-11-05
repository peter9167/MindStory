'use client';

import { Card, CardContent } from '@/components/ui/card';
import EmbeddedLearningRoadmap, { LearningRoadmapData } from './EmbeddedLearningRoadmap';
import { AITutorGuide } from '../AITutorGuide';
import { useState, useEffect } from 'react';

interface LearningRoadmapSectionProps {
	isEditMode: boolean;
	onDataChange: (data: LearningRoadmapData) => void;
	sessionId: string;
	onManualSave?: () => Promise<void>;
	hasPendingChanges?: boolean;
	isAutoSaving?: boolean;
	onHandlerReady?: (handler: any) => void;
}

export default function LearningRoadmapSection({
	isEditMode,
	onDataChange,
	sessionId,
	onManualSave,
	hasPendingChanges = false,
	isAutoSaving = false,
	onHandlerReady
}: LearningRoadmapSectionProps) {
	const [showGuide, setShowGuide] = useState(false);

	useEffect(() => {
		const handleInput = (e: Event) => {
			// input, textarea, select 요소에서 발생한 이벤트만 감지
			const target = e.target as HTMLElement;
			if (
				target.tagName === 'INPUT' ||
				target.tagName === 'TEXTAREA' ||
				target.tagName === 'SELECT'
			) {
				if (!showGuide) {
					setShowGuide(true);
				}
			}
		};

		// input 이벤트 감지 (타이핑 시 발생)
		document.addEventListener('input', handleInput);

		return () => {
			document.removeEventListener('input', handleInput);
		};
	}, [showGuide]);

	return (
		<div className="space-y-6">
			{showGuide && (
				<AITutorGuide
					title="AI 학습 가이드"
					objectives={[
						"① 특정 기간 활용 가능한 공부 시간을 파악할 수 있다.",
						"② 특정 기간 동안 학습할 분량의 과제와 목표를 정한다."
					]}
					method="고정 시간 조사 자료를 통해 공부 가능 시간을 조사하고, 과목별 교재에서 학습해야 할 학습량을 기록하여 체계적인 학습 계획을 수립한다."
					requiredFields={[]}
					enhanced={true}
				/>
			)}

			{/* 학습 로드맵 - 임베디드 컴포넌트 */}
			<EmbeddedLearningRoadmap
				isEditMode={isEditMode}
				onDataChange={onDataChange}
				sessionId={sessionId}
				onManualSave={onManualSave}
				hasPendingChanges={hasPendingChanges}
				isAutoSaving={isAutoSaving}
				onHandlerReady={onHandlerReady}
			/>
		</div>
	);
}