'use client';

// React 훅과 UI 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { studySubjectsApi } from '@/lib/api/time-management';
import type { StudyStatus as StudyStatusType } from '@/types/time-management';
import { Plus, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import StudyStatusTable from '../StudyStatusTable';
// import { useAutoSave } from '@/hooks/useAutoSave'; // 배치 저장으로 대체
// import AutoSaveIndicator from '../AutoSaveIndicator'; // 배치 저장으로 대체


interface StudyStatusSectionProps {
	isEditMode: boolean;
	sessionId: string;
	onCheckSaveStatus?: React.RefObject<(() => Promise<{
		hasData: boolean;
		isValid: boolean;
		missingItems: string[];
	}>) | null>;
}

/**
 * 시간관리 학습 현황 섹션 컴포넌트
 * 
 * 기능:
 * - 개인 학습자의 공부 현황을 체계적으로 관리
 * - 과목별 학습 계획과 우선순위 설정
 * - 주간 학습 시간 추적 및 관리
 * - 학습 기간과 역할 수행 상태 모니터링
 * 
 * 주요 상태:
 * - studyData: 학습 현황 데이터 배열
 * - isEditMode: 편집/보기 모드 전환
 * 
 * 특징:
 * - 반응형 테이블 인터페이스
 * - 우선순위별 시각적 구분
 * - 직관적인 데이터 입력 및 관리
 */

export default function StudyStatusSection({
	isEditMode,
	sessionId,
	onCheckSaveStatus
}: StudyStatusSectionProps) {
	// 🎯 1단계: 기본 상태 정의 (단순하게!)
	const [studyData, setStudyData] = useState<StudyStatusType[]>([]);
	const [originalStudyData, setOriginalStudyData] = useState<StudyStatusType[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);

	// 🚀 데이터 로드 함수 (useCallback으로 안정화)
	const loadDataFromServer = useCallback(async () => {
		try {
			setIsLoading(true);
			const dbData = await studySubjectsApi.getAll(sessionId);
			// DB에서 가져온 데이터에 기본값 추가
			const dataWithDefaults = dbData.map(item => ({
				...item,
			}));
			setStudyData(dataWithDefaults);
			setOriginalStudyData([...dataWithDefaults]); // 원본 데이터 저장
		} catch (error) {
			console.error('데이터 로드 실패:', error);
			toast.error('데이터를 불러올 수 없습니다.');
		} finally {
			setIsLoading(false);
		}
	}, [sessionId]); // sessionId가 변경될 때만 함수 재생성

	// 🎯 데이터 초기화
	useEffect(() => {
		loadDataFromServer();
	}, [loadDataFromServer]);

	// 저장 상태 체크 함수
	const checkSaveStatus = useCallback(async () => {
		const hasData = studyData.length > 0;
		const missingItems: string[] = [];

		// 필수 필드 검증
		studyData.forEach((item, index) => {
			if (!item.subject?.trim()) missingItems.push(`${index + 1}번째 항목의 과목명`);
			if (!item.textbook?.trim()) missingItems.push(`${index + 1}번째 항목의 교재명`);
			if (!item.purpose?.trim()) missingItems.push(`${index + 1}번째 항목의 목적`);
			if (!item.periodStartDate) missingItems.push(`${index + 1}번째 항목의 시작일`);
			if (!item.periodEndDate) missingItems.push(`${index + 1}번째 항목의 종료일`);
		});

		const isValid = hasData && missingItems.length === 0;

		return {
			hasData,
			isValid,
			missingItems
		};
	}, [studyData]);

	// 배치 저장 함수
	const handleSaveData = async () => {
		if (!studyData.length) return;

		setIsSaving(true);
		try {
			// 현재 DB 데이터 가져오기
			const currentDbData = await studySubjectsApi.getAll(sessionId);
			const currentDbIds = currentDbData.map(item => item.id);
			const newDataIds = studyData.map(item => item.id);

			// 배치 작업 구성
			const operations = {
				create: [] as any[],
				update: [] as any[],
				delete: [] as string[]
			};

			// 삭제할 항목들 (DB에는 있지만 현재 데이터에는 없음)
			const itemsToDelete = currentDbIds.filter(id => !newDataIds.includes(id));
			operations.delete = itemsToDelete;

			// 추가/수정할 항목들 - 고정 시간표 방식으로 개선
			for (const item of studyData) {
				const isNewItem = item.id.startsWith('temp-');

				if (isNewItem) {
					// 새 항목 생성
					operations.create.push({
						subject: item.subject,
						textbook: item.textbook,
						purpose: item.purpose,
						priority: item.priority,
						weeklyHours: item.weeklyHours,
						periodStartDate: item.periodStartDate,
						periodEndDate: item.periodEndDate,
						progressStatus: (item as any).progressStatus || '현재까지',
						rolePerformance: item.rolePerformance
					});
				} else {
					// 기존 항목의 경우 원본과 비교해서 변경된 경우에만 업데이트
					const originalItem = originalStudyData.find(orig => orig.id === item.id);

					if (originalItem) {
						// 변경된 필드만 식별
						const changedFields: any = {};
						let hasChanges = false;

						if (originalItem.subject !== item.subject) {
							changedFields.subject = item.subject;
							hasChanges = true;
						}
						if (originalItem.textbook !== item.textbook) {
							changedFields.textbook = item.textbook;
							hasChanges = true;
						}
						if (originalItem.purpose !== item.purpose) {
							changedFields.purpose = item.purpose;
							hasChanges = true;
						}
						if (originalItem.priority !== item.priority) {
							changedFields.priority = item.priority;
							hasChanges = true;
						}
						if (originalItem.weeklyHours !== item.weeklyHours) {
							changedFields.weeklyHours = item.weeklyHours;
							hasChanges = true;
						}
						// Date 객체 비교를 위해 timestamp 사용
						const originalStartTime = originalItem.periodStartDate ? new Date(originalItem.periodStartDate).getTime() : null;
						const currentStartTime = item.periodStartDate ? new Date(item.periodStartDate).getTime() : null;
						if (originalStartTime !== currentStartTime) {
							changedFields.periodStartDate = item.periodStartDate;
							hasChanges = true;
						}
						const originalEndTime = originalItem.periodEndDate ? new Date(originalItem.periodEndDate).getTime() : null;
						const currentEndTime = item.periodEndDate ? new Date(item.periodEndDate).getTime() : null;
						if (originalEndTime !== currentEndTime) {
							changedFields.periodEndDate = item.periodEndDate;
							hasChanges = true;
						}
						if ((originalItem as any).progressStatus !== ((item as any).progressStatus || '현재까지')) {
							changedFields.progressStatus = (item as any).progressStatus || '현재까지';
							hasChanges = true;
						}
						if (originalItem.rolePerformance !== item.rolePerformance) {
							changedFields.rolePerformance = item.rolePerformance;
							hasChanges = true;
						}

						// 실제 변경사항이 있는 경우에만 업데이트 배열에 추가
						if (hasChanges) {
							operations.update.push({
								id: item.id,
								data: changedFields
							});
							console.log('✏️ StudySubject 변경사항 감지:', {
								id: item.id,
								changes: changedFields
							});
						}
					}
				}
			}

			console.log('📊 StudyStatusSection 배치 작업:', {
				create: operations.create.length,
				update: operations.update.length,
				delete: operations.delete.length
			});

			// 배치 API 호출
			if (operations.create.length > 0 || operations.update.length > 0 || operations.delete.length > 0) {
				await studySubjectsApi.batch({
					sessionId,
					operations
				});

				// 저장 후 최신 데이터 다시 로드
				await loadDataFromServer();
				toast.success('학습 현황이 저장되었습니다.');
			} else {
				toast.success('변경사항이 없습니다. 모든 데이터가 이미 저장되어 있습니다.');
			}
		} catch (error) {
			console.error('StudySubject 저장 실패:', error);
			toast.error('저장 중 오류가 발생했습니다.');
		} finally {
			setIsSaving(false);
		}
	};

	// 체크 함수를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onCheckSaveStatus) {
			(onCheckSaveStatus as any).current = checkSaveStatus;
		}
	}, [checkSaveStatus, onCheckSaveStatus]);

	/**
	 * 새로운 학습 항목 추가 - 로컬 상태에만 추가
	 */
	const handleAddStudyItem = () => {
		const tempId = `temp-${Date.now()}`;
		const newItem: StudyStatusType = {
			id: tempId,
			subject: '',
			textbook: '',
			purpose: '',
			priority: '보통',
			weeklyHours: 0,
			periodStartDate: new Date(),
			periodEndDate: null,
			progressStatus: '현재까지',
			rolePerformance: '스스로',
		};

		const newData = [...studyData, newItem];
		setStudyData(newData);

		toast.success('새 학습 항목이 추가되었습니다. 저장 버튼을 눌러 저장해주세요.');
	};








	/**
	 * 학습 항목 수정 - 로컬 상태만 업데이트 (저장 버튼으로 DB 저장)
	 */
	const handleUpdateStudyItem = (id: string, updatedItem: Partial<StudyStatusType>) => {
		// 로컬 상태만 업데이트
		const newData = studyData.map(item =>
			item.id === id ? { ...item, ...updatedItem } : item
		);
		setStudyData(newData);
	};








	/**
	 * 학습 항목 삭제 - 로컬 상태에서만 삭제
	 */
	const handleDeleteStudyItem = (id: string) => {
		if (window.confirm('이 학습 항목을 삭제하시겠습니까?')) {
			const newData = studyData.filter(item => item.id !== id);
			setStudyData(newData);

			toast.success('학습 항목이 삭제되었습니다. 저장 버튼을 눌러 저장해주세요.');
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
						<div className="bg-green-50 p-4 rounded-lg">
							<p className="text-sm text-gray-700 leading-relaxed">
								① 각 과목별 학습 계획을 체계적으로 수립하고 우선순위를 설정하여 효율적인 시간 배분을 실현할 수 있다.
							</p>
							<p className="text-sm text-gray-700 leading-relaxed mt-2">
								② 주간 학습 시간을 모니터링하고 학습 목적에 맞는 역할 수행 상태를 지속적으로 점검할 수 있다.
							</p>
						</div>
					</div>

					{/* 활동방법 섹션 */}
					<div>
						<h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
						<div className="bg-blue-50 p-4 rounded-lg">
							<p className="text-sm text-gray-700">
								각 과목의 교재, 학습 목적, 우선순위, 주간 학습 시간, 기간, 역할 수행 상태를 입력하고 정기적으로 업데이트하여 학습 진행 상황을 관리한다.
							</p>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 학습 현황 테이블 */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center space-x-3">
							<CardTitle className="text-xl font-semibold text-gray-800">
								학습 현황 관리
							</CardTitle>
						</div>

						<div className="flex items-center space-x-2">
							{/* 과목 추가 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleAddStudyItem}
									disabled={isSaving}
									className="flex items-center space-x-2 bg-green-600 hover:bg-green-700 disabled:opacity-50"
									size="sm"
								>
									{isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
									) : (
										<Plus className="h-4 w-4" />
									)}
									<span>{isSaving ? '저장 중...' : '과목 추가'}</span>
								</Button>
							)}

							{/* 전체 저장 버튼 */}
							{isEditMode && studyData.length > 0 && (
								<Button
									onClick={handleSaveData}
									disabled={isSaving}
									className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
									size="sm"
								>
									{isSaving ? (
										<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
									) : (
										<Save className="h-4 w-4" />
									)}
									<span>{isSaving ? '저장 중...' : '모두 저장'}</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex justify-center items-center py-12">
							<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
							<span className="ml-2 text-gray-600">데이터를 불러오는 중...</span>
						</div>
					) : (
						<StudyStatusTable
							data={studyData}
							isEditMode={isEditMode}
							onUpdate={handleUpdateStudyItem}
							onDelete={async (id: string) => handleDeleteStudyItem(id)}
						/>
					)}
				</CardContent>
			</Card>

		</div>
	);
}