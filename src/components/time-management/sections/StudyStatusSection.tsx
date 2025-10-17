'use client';

// React 훅과 UI 컴포넌트 import
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import {
	createDefaultStudySubject,
	studySubjectApi,
	validateStudySubjects
} from '@/lib/api/study-subjects';
import { Plus, Save, Loader2, AlertCircle } from 'lucide-react';
import StudyStatusTable from '../StudyStatusTable';
import ValidationModal from '@/components/ui/validation-modal';

interface StudyStatusSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onHandlerReady?: (handler: ReturnType<typeof useBatchDataHandler>) => void;
}

export default function StudyStatusSection({
	isEditMode,
	sessionId,
	onHandlerReady,
}: StudyStatusSectionProps) {
	// 검증 모달 상태
	const [validationModal, setValidationModal] = useState<{
		isOpen: boolean;
		title: string;
		items: string[];
	}>({
		isOpen: false,
		title: '',
		items: []
	});

	// 범용 배치 핸들러 사용
	const studyHandler = useBatchDataHandler({
		apiEndpoint: '/api/time-management/study-subjects/batch',
		sessionId,
		defaultItem: createDefaultStudySubject,
		modelName: 'StudySubject',
		validate: validateStudySubjects,
		loadData: studySubjectApi.getAll
	});

	// 핸들러를 부모에게 전달
	React.useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(studyHandler);
		}
	}, [onHandlerReady, studyHandler]);

	// 저장 버튼 핸들러 (검증 포함)
	const handleSaveAll = async () => {
		// 1. 클라이언트 검증 실행
		const validationResult = validateStudySubjects(studyHandler.data);

		if (!validationResult.isValid) {
			// 클라이언트 검증 실패 → 모달 표시
			setValidationModal({
				isOpen: true,
				title: '학습 현황 저장 불가',
				items: validationResult.missingItems
			});
			return;
		}

		// 2. 서버 저장 진행
		const saveResult = await studyHandler.saveAll();

		// 3. 서버 에러 처리
		if (!saveResult.success && saveResult.serverErrors) {
			setValidationModal({
				isOpen: true,
				title: '학습 현황 저장 실패',
				items: saveResult.serverErrors
			});
		}
	};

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
						<div className="flex flex-col gap-1">
							<CardTitle className="text-lg sm:text-xl font-semibold text-gray-800">
								학습 현황 관리
							</CardTitle>
							{/* 저장 안 된 변경사항 표시 */}
							{isEditMode && studyHandler.hasUnsavedChanges && (
								<div className="text-xs text-orange-600 flex items-center gap-1">
									<AlertCircle className="h-3 w-3" />
									저장되지 않은 변경사항이 있습니다
								</div>
							)}
						</div>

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
									onClick={handleSaveAll}
									disabled={studyHandler.isSaving}
									className="bg-secondary-600 hover:bg-secondary-700 flex items-center gap-1.5 disabled:opacity-50 flex-1 sm:flex-initial transition-all"
									size="sm"
								>
									{studyHandler.isSaving ? (
										<>
											<Loader2 className="h-4 w-4 animate-spin" />
											<span className="text-sm">저장 중...</span>
										</>
									) : (
										<>
											<Save className="h-4 w-4" />
											<span className="text-sm">저장</span>
										</>
									)}
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{studyHandler.isLoading ? (
						<div className="flex justify-center items-center py-12">
							<Loader2 className="h-8 w-8 animate-spin text-primary" />
							<span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
						</div>
					) : (
						<div className="relative">
							{/* 저장 중 오버레이 */}
							{studyHandler.isSaving && (
								<div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
									<div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3 border">
										<Loader2 className="h-5 w-5 animate-spin text-primary" />
										<span className="text-sm font-medium">저장 중...</span>
									</div>
								</div>
							)}

							<StudyStatusTable
								data={studyHandler.data}
								isEditMode={isEditMode}
								onUpdate={studyHandler.updateItem}
								onDelete={async (id: string) => studyHandler.deleteItem(id)}
							/>
						</div>
					)}
				</CardContent>
			</Card>

			{/* 검증 모달 */}
			<ValidationModal
				isOpen={validationModal.isOpen}
				onClose={() => setValidationModal(prev => ({ ...prev, isOpen: false }))}
				title={validationModal.title}
				items={validationModal.items}
			/>
		</div>
	);
}