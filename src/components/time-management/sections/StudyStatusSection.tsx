'use client';

// React 훅과 UI 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import {
	createDefaultStudySubject,
	studySubjectApi,
	validateStudySubjects
} from '@/lib/api/study-subjects';
import { Plus, Save } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import StudyStatusTable from '../StudyStatusTable';

interface StudyStatusSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onCheckSaveStatus?: {
		current: (() => Promise<{
			hasData: boolean;
			isValid: boolean;
			missingItems: string[];
		}>) | null
	};
}

export default function StudyStatusSection({
	isEditMode,
	sessionId,
	onCheckSaveStatus
}: StudyStatusSectionProps) {
	// 범용 배치 핸들러 사용
	const studyHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/study-subjects/batch',
		sessionId,
		defaultItem: createDefaultStudySubject,
		modelName: 'StudySubject',
		validate: validateStudySubjects,
		loadData: studySubjectApi.getAll
	});

	// 저장 상태 체크 함수
	const checkSaveStatus = useCallback(async () => {
		return await studyHandler.checkSaveStatus();
	}, [studyHandler]);

	// 체크 함수를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onCheckSaveStatus) {
			onCheckSaveStatus.current = checkSaveStatus;
		}
	}, [checkSaveStatus, onCheckSaveStatus]);

	return (
		<div className="space-y-6">
			{/* 활동 목표 및 방법 안내 카드 */}
			<Card>
				<CardContent className="pt-6 space-y-4">
					{/* 활동목표 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
						<div className="bg-gray-50 p-4 rounded-lg border border-border">
							<p className="text-sm text-gray-700 leading-relaxed font-semibold">
								① 각 과목별 학습 계획을 체계적으로 수립하고 우선순위를 설정하여 효율적인 시간 배분을 실현할 수 있다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2 font-semibold">
								② 주간 학습 시간을 모니터링하고 학습 목적에 맞는 역할 수행 상태를 지속적으로 점검할 수 있다.
							</p>
						</div>
					</div>

					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-gray-50 p-4 rounded-lg space-y-2 border border-border">
							<p className="text-sm text-gray-700 font-semibold">
								각 과목의 교재, 학습 목적, 우선순위, 주간 학습 시간, 기간, 역할 수행 상태를 입력하고 정기적으로 업데이트하여 학습 진행 상황을 관리한다.
							</p>
							<div className="pt-2 border-t border-gray-200">
								<p className="text-xs text-gray-600 font-medium">※ 필수 입력 항목</p>
								<ul className="text-xs text-gray-600 mt-1 space-y-0.5 ml-4">
									<li>• 과목명, 교재명, 목적</li>
									<li>• 시작일 (진행상태가 &apos;종료&apos;일 경우 종료일도 필수)</li>
								</ul>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 학습 현황 테이블 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
						<CardTitle className="text-lg sm:text-xl font-semibold text-gray-800">
							학습 현황 관리
						</CardTitle>

						<div className="flex items-center gap-2">
							{/* 과목 추가 버튼 */}
							{isEditMode && (
								<Button
									onClick={() => studyHandler.addItem()}
									className="flex items-center gap-1.5 flex-1 sm:flex-initial"
									size="sm"
								>
									<Plus className="h-4 w-4" />
									<span className="text-sm">과목 추가</span>
								</Button>
							)}

							{/* 전체 저장 버튼 */}
							{isEditMode && studyHandler.data.length > 0 && (
								<Button
									onClick={() => studyHandler.saveAll()}
									disabled={studyHandler.isSaving}
									className="flex items-center gap-1.5 disabled:opacity-50 flex-1 sm:flex-initial"
									size="sm"
								>
									{studyHandler.isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border-b-2" />
									) : (
										<Save className="h-4 w-4" />
									)}
									<span className="text-sm">{studyHandler.isSaving ? '저장 중...' : '모두 저장'}</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{studyHandler.isLoading ? (
						<div className="flex justify-center items-center py-12">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600" />
							<span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
						</div>
					) : (
						<StudyStatusTable
							data={studyHandler.data}
							isEditMode={isEditMode}
							onUpdate={studyHandler.updateItem}
							onDelete={async (id: string) => studyHandler.deleteItem(id)}
						/>
					)}
				</CardContent>
			</Card>

		</div>
	);
}