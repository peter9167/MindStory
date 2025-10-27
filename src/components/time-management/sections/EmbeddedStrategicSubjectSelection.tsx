'use client';

import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { useAutoSave } from '@/hooks/useAutoSave';
import {
	createDefaultExamScope,
	examScopeApi,
	validateExamScopes,
	type ExamScope
} from '@/lib/api/exam-scopes';
import {
	createDefaultOtherSubject,
	otherSubjectApi,
	validateOtherSubjects,
	type OtherSubject
} from '@/lib/api/other-subjects';
import {
	createDefaultStrategicSubjectPlan,
	strategicSubjectPlanApi,
	validateStrategicSubjectPlans,
	type StrategicSubjectPlan
} from '@/lib/api/strategic-subject-plans';
import {
	strategicSubjectSelectionApi,
	type StrategicSubjectSelection
} from '@/lib/api/strategic-subject-selections';
import {
	createDefaultStrategicSubject,
	strategicSubjectApi,
	validateStrategicSubjects,
	type StrategicSubject
} from '@/lib/api/strategic-subjects';
import {
	BookOpen,
	Plus,
	Target,
	Trash2,
	GripVertical
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// 교육 단계별 등급 옵션
const GRADE_OPTIONS = {
	'middle-high': ['1', '2', '3', '4', '5', '6', '7', '8', '9'], // 중/고등학생 (9등급제)
	'university': ['A', 'B', 'C', 'D', 'F'] // 대학생 (학점제)
};

// 교육 단계 옵션
const EDUCATION_LEVELS = [
	{ value: 'middle-high', label: '중/고등학생' },
	{ value: 'university', label: '대학생' }
] as const;

type EducationLevel = 'middle-high' | 'university';

// 순위 옵션
const RANK_OPTIONS = [
	{ value: 1, label: '1순위' },
	{ value: 2, label: '2순위' }
] as const;

// 전략 과목 유형 옵션
const SUBJECT_TYPE_OPTIONS = [
	{ value: '전략과목1', label: '전략과목 1', color: 'bg-primary-100 text-primary-700' },
	{ value: '전략과목2', label: '전략과목 2', color: 'bg-primary-100 text-primary-700' },
	{ value: '취약과목1', label: '취약과목 1', color: 'bg-red-100 text-red-700' },
	{ value: '취약과목2', label: '취약과목 2', color: 'bg-red-100 text-red-700' },
	{ value: '주요과목1', label: '주요과목 1', color: 'bg-green-100 text-green-700' },
	{ value: '주요과목2', label: '주요과목 2', color: 'bg-green-100 text-green-700' }
] as const;

// 드래그 가능한 행 컴포넌트 - 현재 내신 성적
function DraggableGradeRow({
	subject,
	isEditMode,
	currentGradeOptions,
	onUpdate,
	onDelete
}: {
	subject: StrategicSubject;
	isEditMode: boolean;
	currentGradeOptions: string[];
	onUpdate: (id: string, updates: Partial<StrategicSubject>) => void;
	onDelete: (id: string) => void;
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ id: subject.id });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1
	};

	return (
		<tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
			{/* 드래그 핸들 */}
			{isEditMode && (
				<TableCell className="w-12 cursor-grab active:cursor-grabbing">
					<div {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</TableCell>
			)}

			{/* 과목 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={subject.subjectName}
						onChange={(e) => onUpdate(subject.id, { subjectName: e.target.value })}
						placeholder="과목"
						className="h-8 text-center w-14"
					/>
				) : (
					<div className="text-center text-sm">{subject.subjectName || '-'}</div>
				)}
			</TableCell>

			{/* 점수 */}
			<TableCell>
				{isEditMode ? (
					<Input
						type="number"
						value={subject.score ?? ''}
						onChange={(e) => onUpdate(subject.id, {
							score: e.target.value ? parseInt(e.target.value) : null
						})}
						placeholder="점수"
						className="text-center h-8"
					/>
				) : (
					<div className="text-center text-sm">{subject.score ?? '-'}</div>
				)}
			</TableCell>

			{/* 등급 */}
			<TableCell>
				{isEditMode ? (
					<div className="flex flex-wrap gap-1 justify-center">
						{currentGradeOptions.map((grade) => (
							<Button
								key={grade}
								onClick={() => onUpdate(subject.id, { gradeLevel: grade })}
								variant={subject.gradeLevel === grade ? "default" : "outline"}
								size="sm"
								className="w-8 h-8 p-0 text-xs"
							>
								{grade}
							</Button>
						))}
					</div>
				) : (
					<div className="text-center text-sm font-medium">{subject.gradeLevel || '-'}</div>
				)}
			</TableCell>

			{/* 삭제 버튼 */}
			{isEditMode && (
				<TableCell>
					<div className="flex justify-end">
						<Button
							onClick={() => onDelete(subject.id)}
							className="bg-secondary-600 hover:bg-secondary-700"
							size="sm"
						>
							<Trash2 className="h-4 w-4" />
						</Button>
					</div>
				</TableCell>
			)}
		</tr>
	);
}

// 드래그 가능한 행 컴포넌트 - 기타 과목
function DraggableOtherSubjectRow({
	subject,
	isEditMode,
	currentGradeOptions,
	onUpdate,
	onDelete
}: {
	subject: OtherSubject;
	isEditMode: boolean;
	currentGradeOptions: string[];
	onUpdate: (id: string, updates: Partial<OtherSubject>) => void;
	onDelete: (id: string) => void;
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ id: subject.id });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1
	};

	return (
		<tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
			{/* 드래그 핸들 */}
			{isEditMode && (
				<TableCell className="w-12 cursor-grab active:cursor-grabbing">
					<div {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</TableCell>
			)}

			{/* 과목 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={subject.subjectName}
						onChange={(e) => onUpdate(subject.id, { subjectName: e.target.value })}
						placeholder="과목"
						className="h-9 text-center w-14"
					/>
				) : (
					<div className="text-center text-sm font-medium">{subject.subjectName || '-'}</div>
				)}
			</TableCell>

			{/* 점수 */}
			<TableCell>
				{isEditMode ? (
					<Input
						type="number"
						value={subject.score ?? ''}
						onChange={(e) => onUpdate(subject.id, {
							score: e.target.value ? parseInt(e.target.value) : null
						})}
						placeholder="점수"
						className="text-center h-9"
					/>
				) : (
					<div className="text-center text-sm">{subject.score ?? '-'}</div>
				)}
			</TableCell>

			{/* 등급 */}
			<TableCell>
				{isEditMode ? (
					<div className="flex flex-wrap gap-1">
						{currentGradeOptions.map((grade) => (
							<Button
								key={grade}
								onClick={() => onUpdate(subject.id, { gradeLevel: grade })}
								variant={subject.gradeLevel === grade ? "default" : "outline"}
								size="sm"
								className="w-8 h-8 p-0 text-xs"
							>
								{grade}
							</Button>
						))}
					</div>
				) : (
					<div className="text-center text-sm font-medium">{subject.gradeLevel || '-'}</div>
				)}
			</TableCell>

			{/* 비고 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={subject.notes ?? ''}
						onChange={(e) => onUpdate(subject.id, { notes: e.target.value })}
						placeholder="비고"
						className="h-9 text-center"
					/>
				) : (
					<div className="text-center text-sm">{subject.notes || '-'}</div>
				)}
			</TableCell>

			{/* 삭제 버튼 */}
			{isEditMode && (
				<TableCell className="text-right">
					<Button
						onClick={() => onDelete(subject.id)}
						className="bg-secondary-600 hover:bg-secondary-700"
						size="sm"
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</TableCell>
			)}
		</tr>
	);
}

// 드래그 가능한 행 컴포넌트 - 예상 시험 범위
function DraggableExamScopeRow({
	scope,
	isEditMode,
	onUpdate,
	onDelete
}: {
	scope: ExamScope;
	isEditMode: boolean;
	onUpdate: (id: string, updates: Partial<ExamScope>) => void;
	onDelete: (id: string) => void;
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ id: scope.id });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1
	};

	return (
		<tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
			{/* 드래그 핸들 */}
			{isEditMode && (
				<TableCell className="w-12 cursor-grab active:cursor-grabbing">
					<div {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</TableCell>
			)}

			{/* 과목 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={scope.subjectName}
						onChange={(e) => onUpdate(scope.id, { subjectName: e.target.value })}
						placeholder="과목"
						className="h-9 text-center w-14"
					/>
				) : (
					<div className="text-center text-sm font-medium">{scope.subjectName || '-'}</div>
				)}
			</TableCell>

			{/* 예상 범위 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={scope.expectedScope}
						onChange={(e) => onUpdate(scope.id, { expectedScope: e.target.value })}
						placeholder="예: 1단원~3단원"
						className="h-9 text-center"
					/>
				) : (
					<div className="text-center text-sm">{scope.expectedScope || '-'}</div>
				)}
			</TableCell>

			{/* 개수(쪽) */}
			<TableCell>
				{isEditMode ? (
					<Input
						type="number"
						value={scope.pageCount ?? ''}
						onChange={(e) => onUpdate(scope.id, {
							pageCount: e.target.value ? parseInt(e.target.value) : null
						})}
						placeholder="쪽 수"
						className="text-center h-9"
						min="0"
					/>
				) : (
					<div className="text-center text-sm">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
				)}
			</TableCell>

			{/* 활용자료 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={scope.studyMaterials ?? ''}
						onChange={(e) => onUpdate(scope.id, { studyMaterials: e.target.value })}
						placeholder="활용자료"
						className="h-9 text-center"
					/>
				) : (
					<div className="text-center text-sm">{scope.studyMaterials || '-'}</div>
				)}
			</TableCell>

			{/* 삭제 버튼 */}
			{isEditMode && (
				<TableCell className="text-right">
					<Button
						onClick={() => onDelete(scope.id)}
						className="bg-secondary-600 hover:bg-secondary-700"
						size="sm"
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</TableCell>
			)}
		</tr>
	);
}

// 드래그 가능한 행 컴포넌트 - 전략과목 선정
function DraggableStrategicRow({
	plan,
	isEditMode,
	currentGradeOptions,
	onUpdate,
	onDelete
}: {
	plan: StrategicSubjectPlan;
	isEditMode: boolean;
	currentGradeOptions: string[];
	onUpdate: (id: string, updates: Partial<StrategicSubjectPlan>) => void;
	onDelete: (id: string) => void;
}) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ id: plan.id });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.5 : 1
	};

	return (
		<tr ref={setNodeRef} style={style} className={`hover:bg-gray-50 ${isDragging ? 'z-50' : ''}`}>
			{/* 드래그 핸들 */}
			{isEditMode && (
				<TableCell className="w-12 cursor-grab active:cursor-grabbing">
					<div {...attributes} {...listeners}>
						<GripVertical className="h-4 w-4 text-gray-400 hover:text-gray-600" />
					</div>
				</TableCell>
			)}

			{/* 순위 */}
			<TableCell>
				{isEditMode ? (
					<Select
						value={plan.rankOrder.toString()}
						onValueChange={(value) => onUpdate(plan.id, { rankOrder: parseInt(value) })}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{RANK_OPTIONS.map((rank) => (
								<SelectItem key={rank.value} value={rank.value.toString()}>
									{rank.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : (
					<div className="text-center text-sm font-medium">{plan.rankOrder}순위</div>
				)}
			</TableCell>

			{/* 전략 과목 */}
			<TableCell>
				{isEditMode ? (
					<Select
						value={plan.strategicSubject}
						onValueChange={(value) => onUpdate(plan.id, { strategicSubject: value })}
					>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{SUBJECT_TYPE_OPTIONS.map((type) => (
								<SelectItem key={type.value} value={type.value}>
									<span className={`px-2 py-1 rounded text-xs ${type.color}`}>
										{type.label}
									</span>
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : (
					<div className="text-center">
						{(() => {
							const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === plan.strategicSubject);
							return (
								<span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
									{type?.label || plan.strategicSubject}
								</span>
							);
						})()}
					</div>
				)}
			</TableCell>

			{/* 과목 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={plan.subjectName}
						onChange={(e) => onUpdate(plan.id, { subjectName: e.target.value })}
						placeholder="과목"
						className="h-9 text-center w-14"
					/>
				) : (
					<div className="text-center text-sm">{plan.subjectName || '-'}</div>
				)}
			</TableCell>

			{/* 목표점수 */}
			<TableCell>
				{isEditMode ? (
					<Input
						type="number"
						value={plan.targetScore ?? ''}
						onChange={(e) => onUpdate(plan.id, {
							targetScore: e.target.value ? parseInt(e.target.value) : null
						})}
						placeholder="목표점수"
						className="text-center h-9"
					/>
				) : (
					<div className="text-center text-sm">{plan.targetScore ?? '-'}</div>
				)}
			</TableCell>

			{/* 등급 목표 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={plan.gradeTarget}
						onChange={(e) => onUpdate(plan.id, { gradeTarget: e.target.value })}
						placeholder="등급 목표"
						className="h-9 text-center"
					/>
				) : (
					<div className="text-center text-sm font-medium">{plan.gradeTarget || '-'}</div>
				)}
			</TableCell>

			{/* 활용자료 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={plan.studyMaterials ?? ''}
						onChange={(e) => onUpdate(plan.id, { studyMaterials: e.target.value })}
						placeholder="활용자료"
						className="h-9 text-center"
					/>
				) : (
					<div className="text-center text-sm">{plan.studyMaterials || '-'}</div>
				)}
			</TableCell>

			{/* 활용지원 */}
			<TableCell>
				{isEditMode ? (
					<Input
						value={plan.supportResources ?? ''}
						onChange={(e) => onUpdate(plan.id, { supportResources: e.target.value })}
						placeholder="활용지원"
						className="h-9 text-center"
					/>
				) : (
					<div className="text-center text-sm">{plan.supportResources || '-'}</div>
				)}
			</TableCell>

			{/* 삭제 버튼 */}
			{isEditMode && (
				<TableCell className="text-right">
					<Button
						onClick={() => onDelete(plan.id)}
						className="bg-secondary-600 hover:bg-secondary-700"
						size="sm"
					>
						<Trash2 className="h-4 w-4" />
					</Button>
				</TableCell>
			)}
		</tr>
	);
}

interface EmbeddedStrategicSubjectSelectionProps {
	isEditMode: boolean;
	onDataChange: (data: any) => void;
	sessionId: string;
	onManualSave?: () => Promise<void>;
	hasPendingChanges?: boolean;
	isAutoSaving?: boolean;
	onHandlerReady?: (handler: any) => void;
}

export default function EmbeddedStrategicSubjectSelection({
	isEditMode,
	onDataChange,
	sessionId,
	onManualSave,
	hasPendingChanges = false,
	isAutoSaving = false,
	onHandlerReady
}: EmbeddedStrategicSubjectSelectionProps) {

	// 기본 정보 상태
	const [basicInfo, setBasicInfo] = useState<StrategicSubjectSelection | null>(null);
	const [educationLevel, setEducationLevel] = useState<EducationLevel>('middle-high');
	const [isLoadingBasicInfo, setIsLoadingBasicInfo] = useState(true);
	const [isBasicInfoSaving, setIsBasicInfoSaving] = useState(false);

	// Auto-save를 위한 ref (초기 로드 시에는 저장 안 함)
	const isInitialBasicInfoLoadRef = useRef(true);
	const basicInfoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);

	// 현재 교육 단계에 해당하는 등급 옵션 (안전하게 가져오기)
	const currentGradeOptions = useMemo(() => {
		return GRADE_OPTIONS[educationLevel] || GRADE_OPTIONS['middle-high'];
	}, [educationLevel]);

	// 4개의 Auto-save 핸들러
	const strategicSubjectsHandler = useAutoSave<StrategicSubject>({
		sessionId,
		defaultItem: createDefaultStrategicSubject,
		validate: validateStrategicSubjects,
		loadData: strategicSubjectApi.getAll,
		saveData: strategicSubjectApi.saveAll
	});

	const strategicPlansHandler = useAutoSave<StrategicSubjectPlan>({
		sessionId,
		defaultItem: createDefaultStrategicSubjectPlan,
		validate: validateStrategicSubjectPlans,
		loadData: strategicSubjectPlanApi.getAll,
		saveData: strategicSubjectPlanApi.saveAll
	});

	const otherSubjectsHandler = useAutoSave<OtherSubject>({
		sessionId,
		defaultItem: createDefaultOtherSubject,
		validate: validateOtherSubjects,
		loadData: otherSubjectApi.getAll,
		saveData: otherSubjectApi.saveAll
	});

	const examScopesHandler = useAutoSave<ExamScope>({
		sessionId,
		defaultItem: createDefaultExamScope,
		validate: validateExamScopes,
		loadData: examScopeApi.getAll,
		saveData: examScopeApi.saveAll
	});

	// 드래그 앤 드롭 센서 설정
	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates
		})
	);

	// 드래그 앤 드롭 핸들러 - 현재 내신 성적
	const handleGradesDragEnd = useCallback((event: DragEndEvent) => {
		const { active, over } = event;

		if (!over || active.id === over.id) {
			return;
		}

		const currentItems = strategicSubjectsHandler.data;
		const oldIndex = currentItems.findIndex((item) => item.id === active.id);
		const newIndex = currentItems.findIndex((item) => item.id === over.id);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		const reorderedItems = arrayMove(currentItems, oldIndex, newIndex);
		strategicSubjectsHandler.reorderItems(reorderedItems);
	}, [strategicSubjectsHandler]);

	// 드래그 앤 드롭 핸들러 - 전략과목 선정
	const handleStrategicPlansDragEnd = useCallback((event: DragEndEvent) => {
		const { active, over } = event;

		if (!over || active.id === over.id) {
			return;
		}

		const currentItems = strategicPlansHandler.data;
		const oldIndex = currentItems.findIndex((item) => item.id === active.id);
		const newIndex = currentItems.findIndex((item) => item.id === over.id);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		const reorderedItems = arrayMove(currentItems, oldIndex, newIndex);
		strategicPlansHandler.reorderItems(reorderedItems);
	}, [strategicPlansHandler]);

	// 드래그 앤 드롭 핸들러 - 기타 과목
	const handleOtherSubjectsDragEnd = useCallback((event: DragEndEvent) => {
		const { active, over } = event;

		if (!over || active.id === over.id) {
			return;
		}

		const currentItems = otherSubjectsHandler.data;
		const oldIndex = currentItems.findIndex((item) => item.id === active.id);
		const newIndex = currentItems.findIndex((item) => item.id === over.id);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		const reorderedItems = arrayMove(currentItems, oldIndex, newIndex);
		otherSubjectsHandler.reorderItems(reorderedItems);
	}, [otherSubjectsHandler]);

	// 드래그 앤 드롭 핸들러 - 예상 시험 범위
	const handleExamScopesDragEnd = useCallback((event: DragEndEvent) => {
		const { active, over } = event;

		if (!over || active.id === over.id) {
			return;
		}

		const currentItems = examScopesHandler.data;
		const oldIndex = currentItems.findIndex((item) => item.id === active.id);
		const newIndex = currentItems.findIndex((item) => item.id === over.id);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		const reorderedItems = arrayMove(currentItems, oldIndex, newIndex);
		examScopesHandler.reorderItems(reorderedItems);
	}, [examScopesHandler]);

	// 기본 정보 로드
	useEffect(() => {
		const loadBasicInfo = async () => {
			try {
				setIsLoadingBasicInfo(true);
				const info = await strategicSubjectSelectionApi.get(sessionId);
				if (info) {
					setBasicInfo(info);
					// educationStage가 유효한 값인지 확인 후 설정
					const stage = info.educationStage as EducationLevel;
					if (stage === 'middle-high' || stage === 'university') {
						setEducationLevel(stage);
					} else {
						// 유효하지 않은 경우 기본값 유지
						console.warn('Invalid educationStage:', info.educationStage);
					}
				}
			} catch (error) {
				console.error('기본 정보 로드 실패:', error);
			} finally {
				setIsLoadingBasicInfo(false);
				isInitialBasicInfoLoadRef.current = false; // 초기 로드 완료
			}
		};

		loadBasicInfo();
	}, [sessionId]);

	// 기본 정보 저장
	const saveBasicInfo = useCallback(async () => {
		if (!basicInfo) return;

		try {
			setIsBasicInfoSaving(true);

			const data = {
				sessionId,
				gradeLevel: basicInfo.gradeLevel || 1,
				semester: basicInfo.semester || 1,
				examType: basicInfo.examType || '중간고사',
				educationStage: educationLevel,
				ratingSystem: educationLevel === 'middle-high' ? '9등급제' : '학점제'
			};

			await strategicSubjectSelectionApi.createOrUpdate(data);
			// setBasicInfo(saved) 제거 - 클라이언트 상태가 이미 최신이므로 불필요
			// 이렇게 하면 무한 루프 방지 (useAutoSave 패턴과 동일)
		} catch (error) {
			console.error('기본 정보 저장 실패:', error);
			toast.error('기본 정보 저장에 실패했습니다.');
		} finally {
			setIsBasicInfoSaving(false);
		}
	}, [sessionId, basicInfo, educationLevel]);

	// 기본 정보 Auto-save (학년/학기/교육단계 변경 시)
	useEffect(() => {
		// 초기 로드 중에는 저장 안 함 (useAutoSave와 동일한 패턴)
		if (isInitialBasicInfoLoadRef.current) return;
		if (!basicInfo) return;

		// 기존 타이머 취소
		if (basicInfoSaveTimerRef.current) {
			clearTimeout(basicInfoSaveTimerRef.current);
		}

		// 새 타이머 설정 (1초 debounce)
		basicInfoSaveTimerRef.current = setTimeout(() => {
			saveBasicInfo();
		}, 1000);

		// 클린업
		return () => {
			if (basicInfoSaveTimerRef.current) {
				clearTimeout(basicInfoSaveTimerRef.current);
			}
		};
	}, [basicInfo, educationLevel, saveBasicInfo]);

	// 통합 handler 생성 (4개의 sub-handler 통합)
	const unifiedHandler = useMemo(() => ({
		checkSaveStatus: async () => {
			const strategicValidation = await strategicSubjectsHandler.checkSaveStatus();
			const plansValidation = await strategicPlansHandler.checkSaveStatus();
			const otherValidation = await otherSubjectsHandler.checkSaveStatus();
			const examValidation = await examScopesHandler.checkSaveStatus();

			const missingItems: string[] = [];

			// 전략과목은 필수
			if (!strategicValidation.hasData) missingItems.push('전략과목을 추가해주세요');
			if (!plansValidation.hasData) missingItems.push('전략과목 계획을 추가해주세요');
			// 기타과목과 시험범위는 선택사항

			missingItems.push(...strategicValidation.missingItems);
			missingItems.push(...plansValidation.missingItems);
			missingItems.push(...otherValidation.missingItems);
			missingItems.push(...examValidation.missingItems);

			const hasData = strategicValidation.hasData || plansValidation.hasData || otherValidation.hasData || examValidation.hasData;
			const isValid = strategicValidation.isValid && plansValidation.isValid && otherValidation.isValid && examValidation.isValid;

			return {
				hasData,
				isValid,
				missingItems
			};
		}
	}), [strategicSubjectsHandler, strategicPlansHandler, otherSubjectsHandler, examScopesHandler]);

	// 통합 handler를 상위 컴포넌트에 전달
	useEffect(() => {
		if (onHandlerReady) {
			onHandlerReady(unifiedHandler);
		}
	}, [onHandlerReady, unifiedHandler]);


	// 교육 단계 변경 시 모든 등급 초기화
	const handleEducationLevelChange = useCallback((level: EducationLevel) => {
		if (level === educationLevel) return; // 같은 값이면 아무것도 하지 않음

		setEducationLevel(level);

		// 배치 업데이트: 각 핸들러에서 setTimeout을 사용하여 다음 렌더 사이클에 실행
		// 이렇게 하면 여러 업데이트가 한 번에 처리되어 무한 루프를 방지
		setTimeout(() => {
			// 현재 내신 성적의 모든 등급 초기화
			strategicSubjectsHandler.data.forEach(subject => {
				if (subject.gradeLevel) {
					strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: '' });
				}
			});

			// 전략과목의 모든 등급 초기화
			strategicPlansHandler.data.forEach(plan => {
				if (plan.gradeTarget) {
					strategicPlansHandler.updateItem(plan.id, { gradeTarget: '' });
				}
			});

			// 기타 과목의 모든 등급 초기화
			otherSubjectsHandler.data.forEach(subject => {
				if (subject.gradeLevel) {
					otherSubjectsHandler.updateItem(subject.id, { gradeLevel: '' });
				}
			});
		}, 0);
	}, [educationLevel, strategicSubjectsHandler, strategicPlansHandler, otherSubjectsHandler]);

	// 전체 저장 상태
	const isSaving = isBasicInfoSaving || strategicSubjectsHandler.isSaving ||
		strategicPlansHandler.isSaving || otherSubjectsHandler.isSaving ||
		examScopesHandler.isSaving;

	if (isLoadingBasicInfo || strategicSubjectsHandler.isLoading || strategicPlansHandler.isLoading ||
		otherSubjectsHandler.isLoading || examScopesHandler.isLoading) {
		return (
			<div className="flex items-center justify-center p-8">
				<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
				<span className="ml-3 text-gray-600">데이터를 불러오는 중...</span>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* 현재 내신 성적 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-primary-600 text-white">
								<BookOpen className="h-5 w-5" />
							</div>
							<div className="flex flex-col gap-1">
								<div className="flex items-center gap-3">
									<h3 className="text-lg font-semibold">현재 내신 성적</h3>
									<AutoSaveIndicator isSaving={strategicSubjectsHandler.isSaving} />
								</div>
								<p className="text-sm text-gray-500 font-normal">과목별 성적을 입력해주세요</p>
							</div>
						</CardTitle>
						<div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
							{isEditMode && (
								<Button
									onClick={() => strategicSubjectsHandler.addItem()}
									variant="outline"
									size="sm"
									className="flex items-center justify-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>과목 추가</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{/* 학년/학기/교육단계 */}
					{isEditMode && (
						<div className="mb-6 p-4 bg-gray-50 rounded-lg border">
							<div className="flex items-center justify-between mb-3">
								<h4 className="text-sm font-medium text-gray-700">기본 정보</h4>
								<AutoSaveIndicator isSaving={isBasicInfoSaving} />
							</div>
							<div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:flex-wrap sm:gap-3">
								<div className="flex flex-col space-y-1">
									<label className="text-xs font-medium text-gray-700">학년</label>
									<Select
										value={basicInfo?.gradeLevel?.toString() || '1'}
										onValueChange={(value) => {
											const gradeLevel = parseInt(value);
											setBasicInfo(prev => prev ? { ...prev, gradeLevel } : {
												id: '',
												userId: '',
												sessionId,
												gradeLevel,
												semester: 1,
												examType: '중간고사',
												educationStage: educationLevel,
												ratingSystem: educationLevel === 'middle-high' ? '9등급제' : '학점제',
												createdAt: new Date(),
												updatedAt: new Date()
											});
										}}
									>
										<SelectTrigger className="w-full sm:w-24 h-9">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="1">1학년</SelectItem>
											<SelectItem value="2">2학년</SelectItem>
											<SelectItem value="3">3학년</SelectItem>
											{educationLevel === 'university' && (
												<SelectItem value="4">4학년</SelectItem>
											)}
										</SelectContent>
									</Select>
								</div>

								<div className="flex flex-col space-y-1">
									<label className="text-xs font-medium text-gray-700">학기</label>
									<Select
										value={basicInfo?.semester?.toString() || '1'}
										onValueChange={(value) => {
											const semester = parseInt(value);
											setBasicInfo(prev => prev ? { ...prev, semester } : {
												id: '',
												userId: '',
												sessionId,
												gradeLevel: 1,
												semester,
												examType: '중간고사',
												educationStage: educationLevel,
												ratingSystem: educationLevel === 'middle-high' ? '9등급제' : '학점제',
												createdAt: new Date(),
												updatedAt: new Date()
											});
										}}
									>
										<SelectTrigger className="w-full sm:w-24 h-9">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="1">1학기</SelectItem>
											<SelectItem value="2">2학기</SelectItem>
										</SelectContent>
									</Select>
								</div>

								<div className="flex flex-col space-y-1">
									<label className="text-xs font-medium text-gray-700">교육단계</label>
									<Select
										value={educationLevel}
										onValueChange={(value: EducationLevel) => handleEducationLevelChange(value)}
									>
										<SelectTrigger className="w-full sm:w-40 h-9">
											<SelectValue placeholder="선택" />
										</SelectTrigger>
										<SelectContent>
											{EDUCATION_LEVELS.map((level) => (
												<SelectItem key={level.value} value={level.value}>
													{level.label}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>
							</div>
						</div>
					)}

					<div className="mb-4 p-3 bg-primary-50 rounded-lg border border-primary-200">
						<div className="text-sm text-primary-800">
							<strong>선택된 등급 체계:</strong>
							<div className="mt-1 flex flex-wrap gap-1">
								{currentGradeOptions.map((grade, index) => (
									<span key={grade} className="px-2 py-1 bg-primary-100 text-primary-700 rounded text-xs font-medium">
										{grade}
										{educationLevel === 'middle-high' && index === 0 && ' (최상위)'}
										{educationLevel === 'middle-high' && index === currentGradeOptions.length - 1 && ' (최하위)'}
										{educationLevel === 'university' && grade === 'A' && ' (최상)'}
										{educationLevel === 'university' && grade === 'F' && ' (낙제)'}
									</span>
								))}
							</div>
						</div>
					</div>

					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto border rounded-md">
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={handleGradesDragEnd}
						>
							<Table>
								<TableHeader>
									<TableRow className="bg-white">
										{isEditMode && <TableHead className="w-12" />}
										<TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
										<TableHead className="text-center font-semibold min-w-[80px]">점수</TableHead>
										<TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
										{isEditMode && (
											<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
										)}
									</TableRow>
								</TableHeader>
								<TableBody>
									<SortableContext
										items={strategicSubjectsHandler.data.map(subject => subject.id)}
										strategy={verticalListSortingStrategy}
									>
										{strategicSubjectsHandler.data.map((subject) => (
											<DraggableGradeRow
												key={subject.id}
												subject={subject}
												isEditMode={isEditMode}
												currentGradeOptions={currentGradeOptions}
												onUpdate={strategicSubjectsHandler.updateItem}
												onDelete={strategicSubjectsHandler.deleteItem}
											/>
										))}
									</SortableContext>
								</TableBody>
							</Table>
						</DndContext>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3">
						{strategicSubjectsHandler.data.map((subject) => (
							<div key={subject.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
								{/* 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">과목</div>
									{isEditMode ? (
										<Input
											value={subject.subjectName}
											onChange={(e) => strategicSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
											placeholder="과목"
											className="h-8 w-14"
										/>
									) : (
										<div className="text-sm font-medium">{subject.subjectName || '-'}</div>
									)}
								</div>

								{/* 점수 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">점수</div>
									{isEditMode ? (
										<Input
											type="number"
											value={subject.score ?? ''}
											onChange={(e) => strategicSubjectsHandler.updateItem(subject.id, {
												score: e.target.value ? parseInt(e.target.value) : null
											})}
											placeholder="점수"
											className="h-8"
										/>
									) : (
										<div className="text-sm">{subject.score ?? '-'}</div>
									)}
								</div>

								{/* 등급 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">등급</div>
									{isEditMode ? (
										<div className="flex flex-wrap gap-1">
											{currentGradeOptions.map((grade) => (
												<Button
													key={grade}
													onClick={() => strategicSubjectsHandler.updateItem(subject.id, { gradeLevel: grade })}
													variant={subject.gradeLevel === grade ? "default" : "outline"}
													size="sm"
													className="w-8 h-8 p-0 text-xs"
												>
													{grade}
												</Button>
											))}
										</div>
									) : (
										<div className="text-sm font-medium">{subject.gradeLevel || '-'}</div>
									)}
								</div>

								{/* 삭제 버튼 */}
								{isEditMode && (
									<div className="pt-2 border-t border-gray-200">
										<Button
											onClick={() => strategicSubjectsHandler.deleteItem(subject.id)}
											variant="secondary"
											size="sm"
											className="w-full"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											삭제
										</Button>
									</div>
								)}
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* 전략과목 선정하기 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-green-500 text-white">
								<Target className="h-5 w-5" />
							</div>
							<div className="flex flex-col gap-1">
								<div className="flex items-center gap-3">
									<h3 className="text-lg font-semibold">전략과목 선정하기</h3>
									<AutoSaveIndicator isSaving={strategicPlansHandler.isSaving} />
								</div>
								<p className="text-sm text-gray-500 font-normal">우선순위별로 전략과목을 선정해주세요</p>
							</div>
						</CardTitle>
						<div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
							{isEditMode && (
								<Button
									onClick={() => strategicPlansHandler.addItem()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>과목 추가</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto rounded-md border">
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={handleStrategicPlansDragEnd}
						>
							<Table>
								<TableHeader>
									<TableRow className="bg-gray-50">
										{isEditMode && <TableHead className="w-12" />}
										<TableHead className="text-center font-semibold min-w-[100px]">순위</TableHead>
										<TableHead className="text-center font-semibold min-w-[130px]">전략 과목</TableHead>
										<TableHead className="text-center font-semibold min-w-[120px]">과목</TableHead>
										<TableHead className="text-center font-semibold min-w-[100px]">목표점수</TableHead>
										<TableHead className="text-center font-semibold min-w-[120px]">등급 목표</TableHead>
										<TableHead className="text-center font-semibold min-w-[150px]">활용자료</TableHead>
										<TableHead className="text-center font-semibold min-w-[150px]">활용지원</TableHead>
										{isEditMode && (
											<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
										)}
									</TableRow>
								</TableHeader>
								<TableBody>
									<SortableContext
										items={strategicPlansHandler.data.map(plan => plan.id)}
										strategy={verticalListSortingStrategy}
									>
										{strategicPlansHandler.data.map((plan) => (
											<DraggableStrategicRow
												key={plan.id}
												plan={plan}
												isEditMode={isEditMode}
												currentGradeOptions={currentGradeOptions}
												onUpdate={strategicPlansHandler.updateItem}
												onDelete={strategicPlansHandler.deleteItem}
											/>
										))}
									</SortableContext>
								</TableBody>
							</Table>
						</DndContext>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3">
						{strategicPlansHandler.data.map((plan) => (
							<div key={plan.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
								{/* 순위 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">순위</div>
									{isEditMode ? (
										<Select
											value={plan.rankOrder.toString()}
											onValueChange={(value) => strategicPlansHandler.updateItem(plan.id, { rankOrder: parseInt(value) })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{RANK_OPTIONS.map((rank) => (
													<SelectItem key={rank.value} value={rank.value.toString()}>
														{rank.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									) : (
										<div className="text-sm font-medium">{plan.rankOrder}순위</div>
									)}
								</div>

								{/* 전략 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">전략 과목</div>
									{isEditMode ? (
										<Select
											value={plan.strategicSubject}
											onValueChange={(value) => strategicPlansHandler.updateItem(plan.id, { strategicSubject: value })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{SUBJECT_TYPE_OPTIONS.map((type) => (
													<SelectItem key={type.value} value={type.value}>
														<span className={`px-2 py-1 rounded text-xs ${type.color}`}>
															{type.label}
														</span>
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									) : (
										<div>
											{(() => {
												const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === plan.strategicSubject);
												return (
													<span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
														{type?.label || plan.strategicSubject}
													</span>
												);
											})()}
										</div>
									)}
								</div>

								{/* 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">과목</div>
									{isEditMode ? (
										<Input
											value={plan.subjectName}
											onChange={(e) => strategicPlansHandler.updateItem(plan.id, { subjectName: e.target.value })}
											placeholder="과목"
											className="h-9 w-14"
										/>
									) : (
										<div className="text-sm">{plan.subjectName || '-'}</div>
									)}
								</div>

								{/* 목표점수 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">목표점수</div>
									{isEditMode ? (
										<Input
											type="number"
											value={plan.targetScore ?? ''}
											onChange={(e) => strategicPlansHandler.updateItem(plan.id, {
												targetScore: e.target.value ? parseInt(e.target.value) : null
											})}
											placeholder="목표점수"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{plan.targetScore ?? '-'}</div>
									)}
								</div>

								{/* 등급 목표 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">등급 목표</div>
									{isEditMode ? (
										<Input
											value={plan.gradeTarget}
											onChange={(e) => strategicPlansHandler.updateItem(plan.id, { gradeTarget: e.target.value })}
											placeholder="등급 목표"
											className="h-9"
										/>
									) : (
										<div className="text-sm font-medium">{plan.gradeTarget || '-'}</div>
									)}
								</div>

								{/* 활용자료 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">활용자료</div>
									{isEditMode ? (
										<Input
											value={plan.studyMaterials ?? ''}
											onChange={(e) => strategicPlansHandler.updateItem(plan.id, { studyMaterials: e.target.value })}
											placeholder="활용자료"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{plan.studyMaterials || '-'}</div>
									)}
								</div>

								{/* 활용지원 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">활용지원</div>
									{isEditMode ? (
										<Input
											value={plan.supportResources ?? ''}
											onChange={(e) => strategicPlansHandler.updateItem(plan.id, { supportResources: e.target.value })}
											placeholder="활용지원"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{plan.supportResources || '-'}</div>
									)}
								</div>

								{/* 삭제 버튼 */}
								{isEditMode && (
									<div className="pt-2 border-t border-border">
										<Button
											onClick={() => strategicPlansHandler.deleteItem(plan.id)}
											variant="secondary"
											size="sm"
											className="w-full"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											삭제
										</Button>
									</div>
								)}
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* 기타 과목 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-purple-500 text-white">
								<BookOpen className="h-5 w-5" />
							</div>
							<div className="flex flex-col gap-1">
								<div className="flex items-center gap-3">
									<h3 className="text-lg font-semibold">기타 과목</h3>
									<AutoSaveIndicator isSaving={otherSubjectsHandler.isSaving} />
								</div>
								<p className="text-sm text-gray-500 font-normal">전략과목 외의 다른 과목들을 입력해주세요</p>
							</div>
						</CardTitle>
						<div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
							{isEditMode && (
								<Button
									onClick={() => otherSubjectsHandler.addItem()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>과목 추가</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto rounded-md border">
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={handleOtherSubjectsDragEnd}
						>
							<Table>
								<TableHeader>
									<TableRow className="bg-gray-50">
										{isEditMode && <TableHead className="w-12" />}
										<TableHead className="text-center font-semibold min-w-[120px]">과목</TableHead>
										<TableHead className="text-center font-semibold min-w-[100px]">점수</TableHead>
										<TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
										<TableHead className="text-center font-semibold min-w-[150px]">비고</TableHead>
										{isEditMode && (
											<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
										)}
									</TableRow>
								</TableHeader>
								<TableBody>
									<SortableContext
										items={otherSubjectsHandler.data.map(subject => subject.id)}
										strategy={verticalListSortingStrategy}
									>
										{otherSubjectsHandler.data.map((subject) => (
											<DraggableOtherSubjectRow
												key={subject.id}
												subject={subject}
												isEditMode={isEditMode}
												currentGradeOptions={currentGradeOptions}
												onUpdate={otherSubjectsHandler.updateItem}
												onDelete={otherSubjectsHandler.deleteItem}
											/>
										))}
									</SortableContext>
								</TableBody>
							</Table>
						</DndContext>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3">
						{otherSubjectsHandler.data.map((subject) => (
							<div key={subject.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
								{/* 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">과목</div>
									{isEditMode ? (
										<Input
											value={subject.subjectName}
											onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { subjectName: e.target.value })}
											placeholder="과목"
											className="h-8 w-14"
										/>
									) : (
										<div className="text-sm font-medium">{subject.subjectName || '-'}</div>
									)}
								</div>

								{/* 점수 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">점수</div>
									{isEditMode ? (
										<Input
											type="number"
											value={subject.score ?? ''}
											onChange={(e) => otherSubjectsHandler.updateItem(subject.id, {
												score: e.target.value ? parseInt(e.target.value) : null
											})}
											placeholder="점수"
											className="h-8"
										/>
									) : (
										<div className="text-sm">{subject.score ?? '-'}</div>
									)}
								</div>

								{/* 등급 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">등급</div>
									{isEditMode ? (
										<div className="flex flex-wrap gap-1">
											{currentGradeOptions.map((grade) => (
												<Button
													key={grade}
													onClick={() => otherSubjectsHandler.updateItem(subject.id, { gradeLevel: grade })}
													variant={subject.gradeLevel === grade ? "default" : "outline"}
													size="sm"
													className="w-8 h-8 p-0 text-xs"
												>
													{grade}
												</Button>
											))}
										</div>
									) : (
										<div className="text-sm font-medium">{subject.gradeLevel || '-'}</div>
									)}
								</div>

								{/* 비고 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">비고</div>
									{isEditMode ? (
										<Input
											value={subject.notes ?? ''}
											onChange={(e) => otherSubjectsHandler.updateItem(subject.id, { notes: e.target.value })}
											placeholder="비고"
											className="h-8"
										/>
									) : (
										<div className="text-sm">{subject.notes || '-'}</div>
									)}
								</div>

								{/* 삭제 버튼 */}
								{isEditMode && (
									<div className="pt-2 border-t border-gray-200">
										<Button
											onClick={() => otherSubjectsHandler.deleteItem(subject.id)}
											variant="secondary"
											size="sm"
											className="w-full"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											삭제
										</Button>
									</div>
								)}
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* 예상 시험 범위 */}
			<Card>
				<CardHeader>
					<div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-orange-500 text-white">
								<BookOpen className="h-5 w-5" />
							</div>
							<div className="flex flex-col gap-1">
								<div className="flex items-center gap-3">
									<h3 className="text-lg font-semibold">예상 시험 범위</h3>
									<AutoSaveIndicator isSaving={examScopesHandler.isSaving} />
								</div>
								<p className="text-sm text-gray-500 font-normal">과목별 예상 시험 범위를 입력해주세요</p>
							</div>
						</CardTitle>
						<div className="flex flex-col space-y-3 md:flex-row md:items-center md:space-x-3 md:space-y-0">
							{isEditMode && (
								<Button
									onClick={() => examScopesHandler.addItem()}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2"
								>
									<Plus className="h-4 w-4" />
									<span>과목 추가</span>
								</Button>
							)}
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto rounded-md border">
						<DndContext
							sensors={sensors}
							collisionDetection={closestCenter}
							onDragEnd={handleExamScopesDragEnd}
						>
							<Table>
								<TableHeader>
									<TableRow className="bg-gray-50">
										{isEditMode && <TableHead className="w-12" />}
										<TableHead className="text-center font-semibold min-w-[120px]">과목</TableHead>
										<TableHead className="text-center font-semibold min-w-[200px]">예상 범위</TableHead>
										<TableHead className="text-center font-semibold min-w-[100px]">개수(쪽)</TableHead>
										<TableHead className="text-center font-semibold min-w-[150px]">활용자료</TableHead>
										{isEditMode && (
											<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
										)}
									</TableRow>
								</TableHeader>
								<TableBody>
									<SortableContext
										items={examScopesHandler.data.map(scope => scope.id)}
										strategy={verticalListSortingStrategy}
									>
										{examScopesHandler.data.map((scope) => (
											<DraggableExamScopeRow
												key={scope.id}
												scope={scope}
												isEditMode={isEditMode}
												onUpdate={examScopesHandler.updateItem}
												onDelete={examScopesHandler.deleteItem}
											/>
										))}
									</SortableContext>
								</TableBody>
							</Table>
						</DndContext>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3">
						{examScopesHandler.data.map((scope) => (
							<div key={scope.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
								{/* 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">과목</div>
									{isEditMode ? (
										<Input
											value={scope.subjectName}
											onChange={(e) => examScopesHandler.updateItem(scope.id, { subjectName: e.target.value })}
											placeholder="과목"
											className="h-8 w-14"
										/>
									) : (
										<div className="text-sm font-medium">{scope.subjectName || '-'}</div>
									)}
								</div>

								{/* 예상 범위 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">예상 범위</div>
									{isEditMode ? (
										<Input
											value={scope.expectedScope}
											onChange={(e) => examScopesHandler.updateItem(scope.id, { expectedScope: e.target.value })}
											placeholder="예: 1단원~3단원"
											className="h-8"
										/>
									) : (
										<div className="text-sm">{scope.expectedScope || '-'}</div>
									)}
								</div>

								{/* 개수(쪽) */}
								<div>
									<div className="text-xs text-gray-500 mb-1">개수(쪽)</div>
									{isEditMode ? (
										<Input
											type="number"
											value={scope.pageCount ?? ''}
											onChange={(e) => examScopesHandler.updateItem(scope.id, {
												pageCount: e.target.value ? parseInt(e.target.value) : null
											})}
											placeholder="쪽 수"
											className="h-8"
											min="0"
										/>
									) : (
										<div className="text-sm">{scope.pageCount ? `${scope.pageCount}쪽` : '-'}</div>
									)}
								</div>

								{/* 활용자료 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">활용자료</div>
									{isEditMode ? (
										<Input
											value={scope.studyMaterials ?? ''}
											onChange={(e) => examScopesHandler.updateItem(scope.id, { studyMaterials: e.target.value })}
											placeholder="교과서, 문제집 등"
											className="h-8"
										/>
									) : (
										<div className="text-sm">{scope.studyMaterials || '-'}</div>
									)}
								</div>

								{/* 삭제 버튼 */}
								{isEditMode && (
									<div className="pt-2 border-t border-gray-200">
										<Button
											onClick={() => examScopesHandler.deleteItem(scope.id)}
											variant="secondary"
											size="sm"
											className="w-full"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											삭제
										</Button>
									</div>
								)}
							</div>
						))}
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
