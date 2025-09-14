'use client';

// React 훅과 UI 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { studySubjectsApi } from '@/lib/api/time-management';
import { Plus, Save } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import StudyStatusTable from '../StudyStatusTable';
// import { useAutoSave } from '@/hooks/useAutoSave'; // 배치 저장으로 대체
// import AutoSaveIndicator from '../AutoSaveIndicator'; // 배치 저장으로 대체

/**
 * 학습 현황 데이터 구조
 * @interface StudyStatus
 * @property {string} id - 고유 식별자
 * @property {string} subject - 과목명
 * @property {string} textbook - 교재명
 * @property {string} purpose - 학습 목적
 * @property {string} priority - 우선순위 (높음, 보통, 낮음)
 * @property {number} weeklyHours - 주간 평균 시간 (시간)
 * @property {Date | null} periodStartDate - 학습 시작일
 * @property {Date | null} periodEndDate - 학습 종료일
 * @property {string} rolePerformance - 역할 수행 상태
 */
interface StudyStatus {
	id: string;
	subject: string;
	textbook: string;
	purpose: string;
	priority: '높음' | '보통' | '낮음';
	weeklyHours: number;
	periodStartDate: Date | null;
	periodEndDate: Date | null;
	rolePerformance: string;
}

interface StudyStatusSectionProps {
	isEditMode: boolean;
	onDataChange: (data: StudyStatus[]) => void;
	sessionId: string;
	initialData?: StudyStatus[];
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
	onDataChange,
	sessionId,
	initialData
}: StudyStatusSectionProps) {
	// 🎯 1단계: 기본 상태 정의 (단순하게!)
	const [studyData, setStudyData] = useState<StudyStatus[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);

	// 🚀 데이터 로드 함수 (useCallback으로 안정화)
	const loadDataFromServer = useCallback(async () => {
		try {
			setIsLoading(true);
			const dbData = await studySubjectsApi.getAll(sessionId);
			setStudyData(dbData);
		} catch (error) {
			console.error('데이터 로드 실패:', error);
			toast.error('데이터를 불러올 수 없습니다.');
		} finally {
			setIsLoading(false);
		}
	}, [sessionId]); // sessionId가 변경될 때만 함수 재생성

	// 🎯 단순화: 부모 데이터가 있으면 그것만 사용, 없으면 서버에서 가져오기
	const hasInitializedRef = useRef(false);
	useEffect(() => {
		// 이미 초기화했으면 스킵
		if (hasInitializedRef.current) {
			return;
		}

		// 부모에서 데이터를 받았으면 그것만 사용
		if (initialData && initialData.length > 0) {
			setStudyData(initialData);
			setIsLoading(false);
			hasInitializedRef.current = true;
		}
		// 부모 데이터가 없으면 서버에서 가져오기
		else if (!hasInitializedRef.current) {
			hasInitializedRef.current = true;
			loadDataFromServer();
		}
	}, [initialData, loadDataFromServer]); // 의존성 배열에 함수 추가


	/**
	 * 새로운 학습 항목 추가 - 로컬 상태에만 추가
	 */
	const handleAddStudyItem = () => {
		const tempId = `temp-${Date.now()}`;
		const newItem: StudyStatus = {
			id: tempId,
			subject: '',
			textbook: '',
			purpose: '',
			priority: '보통',
			weeklyHours: 0,
			periodStartDate: new Date(),
			periodEndDate: new Date(),
			rolePerformance: '계획 중',
		};

		const newData = [...studyData, newItem];
		setStudyData(newData);
		onDataChange(newData);
		
		toast.success('새 학습 항목이 추가되었습니다. 저장 버튼을 눌러 저장해주세요.');
	};








	/**
	 * 학습 항목 수정 - 로컬 상태만 업데이트 (저장 버튼으로 DB 저장)
	 */
	const handleUpdateStudyItem = (id: string, updatedItem: Partial<StudyStatus>) => {
		// 로컬 상태만 업데이트
		const newData = studyData.map(item =>
			item.id === id ? { ...item, ...updatedItem } : item
		);
		setStudyData(newData);
		onDataChange(newData);
	};

	/**
	 * 전체 저장 - 배치 API를 사용하여 한 번에 저장
	 */
	const handleSaveAll = async () => {
		if (isSaving) return;

		setIsSaving(true);
		try {
			// 기존 데이터와 비교하여 변경사항 분류
			const originalData = await studySubjectsApi.getAll(sessionId);
			
			const operations = {
				create: [] as any[],
				update: [] as { id: string; data: any }[],
				delete: [] as string[]
			};

			// 1. 새로 추가된 항목 (임시 ID)
			const newItems = studyData.filter(item => item.id.startsWith('temp-'));
			operations.create = newItems.map(item => ({
				subject: item.subject || '',
				textbook: item.textbook || '',
				purpose: item.purpose || '',
				priority: item.priority || '보통', // 한국어 우선순위 그대로 전송
				weeklyHours: item.weeklyHours || 0,
				periodStartDate: item.periodStartDate ? item.periodStartDate.toISOString().split('T')[0] : null,
				periodEndDate: item.periodEndDate ? item.periodEndDate.toISOString().split('T')[0] : null,
				rolePerformance: item.rolePerformance || ''
			}));

			// 2. 수정된 항목
			const existingItems = studyData.filter(item => !item.id.startsWith('temp-'));
			for (const item of existingItems) {
				const original = originalData.find(orig => orig.id === item.id);
				if (original) {
					// 변경사항이 있는지 확인
					const hasChanges = 
						original.subject !== item.subject ||
						original.textbook !== item.textbook ||
						original.purpose !== item.purpose ||
						original.priority !== item.priority ||
						original.weeklyHours !== item.weeklyHours ||
						original.rolePerformance !== item.rolePerformance;

					if (hasChanges) {
						operations.update.push({
							id: item.id,
							data: {
								subject: item.subject || '',
								textbook: item.textbook || '',
								purpose: item.purpose || '',
								priority: item.priority || '보통', // 한국어 우선순위 그대로 전송
								weeklyHours: item.weeklyHours || 0,
								periodStartDate: item.periodStartDate ? item.periodStartDate.toISOString().split('T')[0] : null,
								periodEndDate: item.periodEndDate ? item.periodEndDate.toISOString().split('T')[0] : null,
								rolePerformance: item.rolePerformance || ''
							}
						});
					}
				}
			}

			// 3. 삭제된 항목
			const currentIds = studyData.map(item => item.id);
			const deletedIds = originalData
				.filter(orig => !currentIds.includes(orig.id))
				.map(orig => orig.id);
			operations.delete = deletedIds;

			// 배치 API 호출
			if (operations.create.length > 0 || operations.update.length > 0 || operations.delete.length > 0) {
				await studySubjectsApi.batch({
					sessionId,
					operations
				});

				// 성공 시 서버에서 최신 데이터 다시 로드
				await loadDataFromServer();
				
				const totalOperations = operations.create.length + operations.update.length + operations.delete.length;
				toast.success(`모든 변경사항이 저장되었습니다. (${totalOperations}개 작업 완료)`);
			} else {
				toast.info('저장할 변경사항이 없습니다.');
			}

		} catch (error) {
			console.error('전체 저장 실패:', error);
			toast.error('저장 중 오류가 발생했습니다.');
		} finally {
			setIsSaving(false);
		}
	};







	/**
	 * 학습 항목 삭제 - 로컬 상태에서만 삭제
	 */
	const handleDeleteStudyItem = (id: string) => {
		if (window.confirm('이 학습 항목을 삭제하시겠습니까?')) {
			const newData = studyData.filter(item => item.id !== id);
			setStudyData(newData);
			onDataChange(newData);
			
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
									onClick={handleSaveAll}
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