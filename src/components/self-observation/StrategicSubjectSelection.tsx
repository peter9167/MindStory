'use client';

import { Badge } from '@/components/ui/badge';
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
import { weeklyPlanRowsApi } from '@/lib/api/time-management';
import {
	ArrowLeft,
	ArrowRight,
	BookOpen,
	Edit,
	Eye,
	Plus,
	RotateCcw,
	Target,
	Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

// 개별 과목 타입
export interface SubjectScore {
	id: string;
	subject: string;
	score: string;
	grade: string; // A, B, C, D, F 등급
}

// 현재 내신 성적 개별 행 타입
export interface GradeRow {
	id: string;
	grade: string;
	semester: string;
	exam: string;
	subjectScores: SubjectScore[];
}

// 현재 내신 성적 데이터 타입
export interface GradeData {
	rows: GradeRow[];
}

// 전략과목 개별 행 데이터 타입
export interface StrategicSubjectRow {
	id: string;
	rank: '1순위' | '2순위'; // 순위 선택
	subjectType: '전략과목1' | '전략과목2' | '취약과목1' | '취약과목2' | '주요과목1' | '주요과목2'; // 전략 과목 유형
	subjectName: string; // 과목명
	targetScore: string; // 목표점수
	grade: string; // 등급
	resources: string; // 활용자료
	support: string; // 활용지원
}

// 예상 시험 범위 데이터 타입
export interface ExamScope {
	id: string;
	subject: string;
	scope: string;
	count: number | string; // 쪽 수 (숫자)
	resources: string;
}

// 전략과목 선정 전체 데이터 타입
export interface StrategicSubjectData {
	educationLevel: EducationLevel;
	currentGrades: GradeData;
	strategicSubjects: StrategicSubjectRow[];
	otherSubjects: string;
	totalScore: string;
	examScopes: ExamScope[];
}

// 기본 과목 목록 (참고용)
// const DEFAULT_SUBJECTS = [
//   '국어', '수학', '영어', '사회', '과학', '기술·가정', '체육', '음악', '미술'
// ];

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
	{ value: '1순위', label: '1순위' },
	{ value: '2순위', label: '2순위' }
] as const;

// 전략 과목 유형 옵션
const SUBJECT_TYPE_OPTIONS = [
	{ value: '전략과목1', label: '전략과목 1', color: 'bg-blue-100 text-blue-700' },
	{ value: '전략과목2', label: '전략과목 2', color: 'bg-blue-100 text-blue-700' },
	{ value: '취약과목1', label: '취약과목 1', color: 'bg-red-100 text-red-700' },
	{ value: '취약과목2', label: '취약과목 2', color: 'bg-red-100 text-red-700' },
	{ value: '주요과목1', label: '주요과목 1', color: 'bg-green-100 text-green-700' },
	{ value: '주요과목2', label: '주요과목 2', color: 'bg-green-100 text-green-700' }
] as const;

// 기본 과목 점수 생성 함수
const createDefaultSubjectScore = (): SubjectScore => ({
	id: `subject-${Date.now()}-${Math.random()}`,
	subject: '',
	score: '',
	grade: ''
});

// 기본 성적 행 생성 함수
const createDefaultGradeRow = (): GradeRow => ({
	id: `grade-${Date.now()}-${Math.random()}`,
	grade: '',
	semester: '',
	exam: '',
	subjectScores: [
		createDefaultSubjectScore(),
		createDefaultSubjectScore(),
		createDefaultSubjectScore()
	] // 기본 3개 과목으로 시작
});

// 기본 성적 데이터
const DEFAULT_GRADES: GradeData = {
	rows: [createDefaultGradeRow()]
};

// 기본 전략과목 행 생성 함수
const createDefaultStrategicSubjectRow = (): StrategicSubjectRow => ({
	id: `strategic-${Date.now()}-${Math.random()}`,
	rank: '1순위',
	subjectType: '전략과목1',
	subjectName: '',
	targetScore: '',
	grade: '',
	resources: '',
	support: ''
});

// 기본 예상 시험 범위 생성 함수
const createDefaultExamScope = (): ExamScope => ({
	id: `exam-${Date.now()}-${Math.random()}`,
	subject: '',
	scope: '',
	count: '',
	resources: ''
});

interface StrategicSubjectSelectionProps {
	onDataChange?: (data: StrategicSubjectData) => void;
	hideHeader?: boolean;
	hideNavigation?: boolean;
	isEmbedded?: boolean;
}

export default function StrategicSubjectSelection({
	onDataChange,
	hideHeader = false,
	hideNavigation = false,
	isEmbedded = false
}: StrategicSubjectSelectionProps = {}) {
	const router = useRouter();

	// Edit/View 모드 상태 관리
	const [isEditMode, setIsEditMode] = useState(true);

	// 전체 데이터 상태
	const [data, setData] = useState<StrategicSubjectData>({
		educationLevel: 'middle-high', // 기본값은 중/고등학생
		currentGrades: DEFAULT_GRADES,
		strategicSubjects: [createDefaultStrategicSubjectRow()], // 기본 1개 행으로 시작
		otherSubjects: '',
		totalScore: '',
		examScopes: [createDefaultExamScope()] // 기본 1개 행으로 시작
	});

	// DB에서 데이터 로드
	useEffect(() => {
		loadStrategicSubjectData();
	}, []);

	// 데이터 변경 시 부모에게 알림
	useEffect(() => {
		if (onDataChange) {
			onDataChange(data);
		}
	}, [data, onDataChange]);

	const loadStrategicSubjectData = async () => {
		try {
			const planRows = await weeklyPlanRowsApi.getAll();
			// STRATEGY_ 프리픽스로 저장된 데이터 찾기
			const strategyRows = planRows.filter(row => row.weekLabel.startsWith('STRATEGY_'));

			if (strategyRows.length > 0) {
				// 기본 정보 로드
				const basicInfo = planRows.find(row => row.weekLabel === 'STRATEGY_BASIC');

				let loadedData: StrategicSubjectData = { ...data };

				if (basicInfo) {
					// 기본 정보 파싱
					try {
						const basicDataStr = basicInfo.monday || '{}';
						const basicData = JSON.parse(basicDataStr);
						loadedData = {
							...loadedData,
							educationLevel: basicData.educationLevel || 'middle-high',
							otherSubjects: basicData.otherSubjects || '',
							totalScore: basicData.totalScore || ''
						};
					} catch (error) {
						console.error('기본 정보 파싱 실패:', error);
					}
				}

				// 현재 내신 성적 로드
				const gradesInfo = planRows.find(row => row.weekLabel === 'STRATEGY_GRADES');
				if (gradesInfo) {
					try {
						const gradesData = JSON.parse(gradesInfo.monday || '{}');
						loadedData.currentGrades = gradesData;
					} catch (error) {
						console.error('성적 데이터 파싱 실패:', error);
					}
				}

				// 전략과목 데이터 로드
				const strategicInfo = planRows.find(row => row.weekLabel === 'STRATEGY_SUBJECTS');
				if (strategicInfo) {
					try {
						const strategicData = JSON.parse(strategicInfo.monday || '[]');
						loadedData.strategicSubjects = strategicData;
					} catch (error) {
						console.error('전략과목 데이터 파싱 실패:', error);
					}
				}

				// 예상 시험 범위 로드
				const examInfo = planRows.find(row => row.weekLabel === 'STRATEGY_EXAMS');
				if (examInfo) {
					try {
						const examData = JSON.parse(examInfo.monday || '[]');
						loadedData.examScopes = examData;
					} catch (error) {
						console.error('시험 범위 데이터 파싱 실패:', error);
					}
				}

				setData(loadedData);
				console.log('전략과목 데이터 DB에서 로드 완료');
			}
		} catch (error) {
			console.error('전략과목 데이터 로드 실패:', error);

			// DB 로드 실패시 localStorage 백업 사용
			const savedData = localStorage.getItem('strategic-subject-data');
			if (savedData) {
				try {
					const parsedData = JSON.parse(savedData);
					setData(parsedData);
					console.log('localStorage에서 백업 데이터 로드 완료');
				} catch (error) {
					console.error('localStorage 데이터 로드 실패:', error);
				}
			}
		}
	};

	/**
	 * 현재 내신 성적 행 업데이트
	 */
	const handleGradeRowUpdate = useCallback((rowId: string, field: keyof GradeRow, value: string | string[]) => {
		setData(prev => ({
			...prev,
			currentGrades: {
				...prev.currentGrades,
				rows: prev.currentGrades.rows.map(row =>
					row.id === rowId ? { ...row, [field]: value } : row
				)
			}
		}));
	}, []);

	/**
	 * 과목 점수 업데이트
	 */
	const handleSubjectScoreUpdate = useCallback((rowId: string, subjectId: string, field: keyof SubjectScore, value: string) => {
		setData(prev => ({
			...prev,
			currentGrades: {
				...prev.currentGrades,
				rows: prev.currentGrades.rows.map(row =>
					row.id === rowId ? {
						...row,
						subjectScores: row.subjectScores.map(subjectScore =>
							subjectScore.id === subjectId ? { ...subjectScore, [field]: value } : subjectScore
						)
					} : row
				)
			}
		}));
	}, []);

	/**
	 * 내신 성적 행 추가
	 */
	const handleAddGradeRow = useCallback(() => {
		const newRow = createDefaultGradeRow();
		setData(prev => ({
			...prev,
			currentGrades: {
				...prev.currentGrades,
				rows: [...prev.currentGrades.rows, newRow]
			}
		}));
	}, []);

	/**
	 * 내신 성적 행 삭제
	 */
	const handleDeleteGradeRow = useCallback((rowId: string) => {
		setData(prev => ({
			...prev,
			currentGrades: {
				...prev.currentGrades,
				rows: prev.currentGrades.rows.filter(row => row.id !== rowId)
			}
		}));
	}, []);

	/**
	 * 과목 추가
	 */
	const handleAddSubject = useCallback((rowId: string) => {
		const newSubject = createDefaultSubjectScore();
		setData(prev => ({
			...prev,
			currentGrades: {
				...prev.currentGrades,
				rows: prev.currentGrades.rows.map(row =>
					row.id === rowId ? {
						...row,
						subjectScores: [...row.subjectScores, newSubject]
					} : row
				)
			}
		}));
	}, []);

	/**
	 * 과목 삭제
	 */
	const handleDeleteSubject = useCallback((rowId: string, subjectId: string) => {
		setData(prev => ({
			...prev,
			currentGrades: {
				...prev.currentGrades,
				rows: prev.currentGrades.rows.map(row =>
					row.id === rowId ? {
						...row,
						subjectScores: row.subjectScores.filter(subject => subject.id !== subjectId)
					} : row
				)
			}
		}));
	}, []);

	/**
	 * 전략과목 행 업데이트
	 */
	const handleStrategicSubjectUpdate = useCallback((rowId: string, field: keyof StrategicSubjectRow, value: string) => {
		setData(prev => ({
			...prev,
			strategicSubjects: prev.strategicSubjects.map(row =>
				row.id === rowId ? { ...row, [field]: value } : row
			)
		}));
	}, []);

	/**
	 * 전략과목 행 추가
	 */
	const handleAddStrategicSubject = useCallback(() => {
		const newRow = createDefaultStrategicSubjectRow();
		setData(prev => ({
			...prev,
			strategicSubjects: [...prev.strategicSubjects, newRow]
		}));
	}, []);

	/**
	 * 전략과목 행 삭제
	 */
	const handleDeleteStrategicSubject = useCallback((rowId: string) => {
		setData(prev => ({
			...prev,
			strategicSubjects: prev.strategicSubjects.filter(row => row.id !== rowId)
		}));
	}, []);

	/**
	 * 예상 시험 범위 업데이트
	 */
	const handleExamScopeUpdate = useCallback((scopeId: string, field: keyof ExamScope, value: string | number) => {
		setData(prev => ({
			...prev,
			examScopes: prev.examScopes.map(scope =>
				scope.id === scopeId ? { ...scope, [field]: value } : scope
			)
		}));
	}, []);

	/**
	 * 예상 시험 범위 행 추가
	 */
	const handleAddExamScope = useCallback(() => {
		const newScope = createDefaultExamScope();
		setData(prev => ({
			...prev,
			examScopes: [...prev.examScopes, newScope]
		}));
	}, []);

	/**
	 * 예상 시험 범위 행 삭제
	 */
	const handleDeleteExamScope = useCallback((scopeId: string) => {
		setData(prev => ({
			...prev,
			examScopes: prev.examScopes.filter(scope => scope.id !== scopeId)
		}));
	}, []);

	/**
	 * 교육 단계 변경
	 */
	const handleEducationLevelChange = useCallback((level: EducationLevel) => {
		setData(prev => ({
			...prev,
			educationLevel: level,
			// 교육 단계가 변경되면 모든 등급 정보를 초기화
			currentGrades: {
				...prev.currentGrades,
				rows: prev.currentGrades.rows.map(row => ({
					...row,
					subjectScores: row.subjectScores.map(subject => ({
						...subject,
						grade: '' // 등급 초기화
					}))
				}))
			},
			strategicSubjects: prev.strategicSubjects.map(row => ({
				...row,
				grade: '' // 전략과목 등급도 초기화
			}))
		}));
	}, []);

	/**
	 * 전체 데이터 저장 (현재 사용하지 않음 - 자동 저장됨)
	 */
	// const handleSave = useCallback(async () => {
	//   try {
	//     // 1. 기존 전략과목 데이터 삭제
	//     const existingRows = await weeklyPlanRowsApi.getAll();
	//     const strategyRows = existingRows.filter(row => row.weekLabel.startsWith('STRATEGY_'));
	//
	//     for (const row of strategyRows) {
	//       try {
	//         await weeklyPlanRowsApi.delete(row.id);
	//         console.log(`기존 전략과목 행 삭제 성공: ${row.weekLabel}`);
	//       } catch (deleteError) {
	//         console.error(`기존 전략과목 행 삭제 실패 (${row.weekLabel}):`, deleteError);
	//       }
	//     }

	//     // 2. 기본 정보 저장
	//     const basicData = {
	//       educationLevel: data.educationLevel,
	//       otherSubjects: data.otherSubjects,
	//       totalScore: data.totalScore
	//     };
	//
	//     await weeklyPlanRowsApi.create({
	//       weekLabel: 'STRATEGY_BASIC',
	//       monday: JSON.stringify(basicData),
	//     });

	//     // 3. 현재 내신 성적 저장
	//     await weeklyPlanRowsApi.create({
	//       weekLabel: 'STRATEGY_GRADES',
	//       monday: JSON.stringify(data.currentGrades),
	//     });

	//     // 4. 전략과목 데이터 저장
	//     await weeklyPlanRowsApi.create({
	//       weekLabel: 'STRATEGY_SUBJECTS',
	//       monday: JSON.stringify(data.strategicSubjects),
	//     });

	//     // 5. 예상 시험 범위 저장
	//     await weeklyPlanRowsApi.create({
	//       weekLabel: 'STRATEGY_EXAMS',
	//       monday: JSON.stringify(data.examScopes),
	//     });

	//     // 6. localStorage 백업도 유지
	//     const dataToSave = {
	//       ...data,
	//       updatedAt: new Date().toISOString()
	//     };
	//     localStorage.setItem('strategic-subject-data', JSON.stringify(dataToSave));
	//
	//     toast.success('전략과목 선정이 저장되었습니다.');
	//     setIsEditMode(false);
	//
	//   } catch (error) {
	//     console.error('전략과목 데이터 저장 실패:', error);
	//
	//     // DB 저장 실패시에도 localStorage에는 저장
	//     try {
	//       const dataToSave = {
	//         ...data,
	//         updatedAt: new Date().toISOString()
	//       };
	//       localStorage.setItem('strategic-subject-data', JSON.stringify(dataToSave));
	//       toast.success('로컬에 임시 저장되었습니다. 서버 연결 복구 후 다시 저장해주세요.');
	//     } catch (localError) {
	//       console.error('localStorage 저장 실패:', localError);
	//       toast.error('저장에 실패했습니다. 다시 시도해주세요.');
	//     }
	//   }
	// }, [data]);

	/**
	 * 데이터 초기화
	 */
	const handleReset = useCallback(async () => {
		try {
			// 1. DB에서 전략과목 데이터 삭제
			const existingRows = await weeklyPlanRowsApi.getAll();
			const strategyRows = existingRows.filter(row => row.weekLabel.startsWith('STRATEGY_'));

			for (const row of strategyRows) {
				await weeklyPlanRowsApi.delete(row.id);
			}

			// 2. 로컬 상태 초기화
			setData({
				educationLevel: 'middle-high',
				currentGrades: DEFAULT_GRADES,
				strategicSubjects: [createDefaultStrategicSubjectRow()],
				otherSubjects: '',
				totalScore: '',
				examScopes: [createDefaultExamScope()]
			});

			// 3. localStorage도 삭제
			localStorage.removeItem('strategic-subject-data');

			toast.success('전략과목 데이터가 초기화되었습니다.');
		} catch (error) {
			console.error('데이터 초기화 실패:', error);
			toast.error('초기화에 실패했습니다.');
		}
	}, []);

	return (
		<div className={isEmbedded ? "" : "container mx-auto px-4 py-8"}>
			{/* 페이지 헤더 섹션 - hideHeader가 true이면 숨김 */}
			{!hideHeader && (
				<div className="text-center mb-8">
					<Badge variant="outline" className="mb-4">
						전략과목 선정
					</Badge>
					<div className="flex items-center justify-center mb-4 space-x-4">
						<h1 className="text-3xl font-bold text-gray-900">
							전략과목 선정
						</h1>
						<div className="flex items-center space-x-2">
							{/* View/Edit 토글 버튼 */}
							<Button
								onClick={() => setIsEditMode(!isEditMode)}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2"
							>
								{isEditMode ? (
									<>
										<Eye className="h-4 w-4" />
										<span>View</span>
									</>
								) : (
									<>
										<Edit className="h-4 w-4" />
										<span>Edit</span>
									</>
								)}
							</Button>
							{/* 초기화 버튼 */}
							{isEditMode && (
								<Button
									onClick={handleReset}
									variant="outline"
									size="sm"
									className="flex items-center space-x-2 text-red-600 hover:text-red-700 hover:bg-red-50"
								>
									<RotateCcw className="h-4 w-4" />
									<span>초기화</span>
								</Button>
							)}
						</div>
					</div>
				</div>
			)}

			{/* 현재 내신 성적 */}
			<Card className="mb-8">
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-blue-500 text-white">
								<BookOpen className="h-5 w-5" />
							</div>
							<div>
								<h3 className="text-lg font-semibold">현재 내신 성적</h3>
								<p className="text-sm text-gray-500 font-normal">학기별 성적을 입력해주세요</p>
							</div>
						</CardTitle>
						{isEditMode && (
							<Button
								onClick={handleAddGradeRow}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2"
							>
								<Plus className="h-4 w-4" />
								<span>시험 추가</span>
							</Button>
						)}
					</div>
				</CardHeader>
				<CardContent>
					<div className="space-y-6">
						{data.currentGrades.rows.map((row) => (
							<div key={row.id} className="border rounded-lg p-4 bg-gray-50">
								{/* 학년/학기/시험/교육단계 정보 입력 */}
								<div className="mb-4 space-y-3">
									{isEditMode ? (
										<>
											<div className="flex flex-col space-y-3 sm:space-y-0 sm:flex-row sm:flex-wrap sm:gap-3">
												<div className="flex flex-col space-y-1">
													<label className="text-xs font-medium text-gray-700">학년</label>
													<Input
														value={row.grade}
														onChange={(e) => handleGradeRowUpdate(row.id, 'grade', e.target.value)}
														placeholder="1"
														className="w-full sm:w-20 h-9"
													/>
												</div>
												<div className="flex flex-col space-y-1">
													<label className="text-xs font-medium text-gray-700">학기</label>
													<Input
														value={row.semester}
														onChange={(e) => handleGradeRowUpdate(row.id, 'semester', e.target.value)}
														placeholder="1"
														className="w-full sm:w-20 h-9"
													/>
												</div>
												<div className="flex flex-col space-y-1">
													<label className="text-xs font-medium text-gray-700">시험</label>
													<Input
														value={row.exam}
														onChange={(e) => handleGradeRowUpdate(row.id, 'exam', e.target.value)}
														placeholder="중간고사"
														className="w-full sm:w-32 h-9"
													/>
												</div>
												<div className="flex flex-col space-y-1">
													<label className="text-xs font-medium text-gray-700">교육단계</label>
													<Select
														value={data.educationLevel}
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
											{data.currentGrades.rows.length > 1 && (
												<Button
													onClick={() => handleDeleteGradeRow(row.id)}
													variant="secondary"
													size="sm"
													className="w-full sm:w-auto"
												>
													<Trash2 className="h-4 w-4 mr-2" />
													시험 삭제
												</Button>
											)}
										</>
									) : (
										<div className="flex flex-wrap gap-2 text-sm font-medium">
											<span>{row.grade}학년</span>
											<span>{row.semester}학기</span>
											<span>{row.exam}</span>
											<span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs">
												{EDUCATION_LEVELS.find(level => level.value === data.educationLevel)?.label}
											</span>
										</div>
									)}
								</div>

								{/* 등급 체계 안내 */}
								<div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
									<div className="text-sm text-blue-800">
										<strong>선택된 등급 체계:</strong>
										<div className="mt-1 flex flex-wrap gap-1">
											{GRADE_OPTIONS[data.educationLevel].map((grade, index) => (
												<span key={grade} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
													{grade}
													{data.educationLevel === 'middle-high' && index === 0 && ' (최상위)'}
													{data.educationLevel === 'middle-high' && index === GRADE_OPTIONS[data.educationLevel].length - 1 && ' (최하위)'}
													{data.educationLevel === 'university' && grade === 'A' && ' (최상)'}
													{data.educationLevel === 'university' && grade === 'F' && ' (낙제)'}
												</span>
											))}
										</div>
									</div>
								</div>

								{/* 데스크톱 테이블 뷰 */}
								<div className="hidden md:block overflow-x-auto">
									<Table>
										<TableHeader>
											<TableRow className="bg-white">
												<TableHead className="text-center font-semibold min-w-[100px]">과목</TableHead>
												<TableHead className="text-center font-semibold min-w-[80px]">점수</TableHead>
												<TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
												{isEditMode && (
													<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
												)}
											</TableRow>
										</TableHeader>
										<TableBody>
											{row.subjectScores.map((subjectScore) => (
												<TableRow key={subjectScore.id} className="hover:bg-gray-50">
													{/* 과목명 */}
													<TableCell>
														{isEditMode ? (
															<Input
																value={subjectScore.subject}
																onChange={(e) => handleSubjectScoreUpdate(row.id, subjectScore.id, 'subject', e.target.value)}
																placeholder="과목명"
																className="h-8 text-center"
															/>
														) : (
															<div className="text-center text-sm">
																{subjectScore.subject || '-'}
															</div>
														)}
													</TableCell>

													{/* 점수 */}
													<TableCell>
														{isEditMode ? (
															<Input
																value={subjectScore.score}
																onChange={(e) => handleSubjectScoreUpdate(row.id, subjectScore.id, 'score', e.target.value)}
																placeholder="점수"
																className="text-center h-8"
															/>
														) : (
															<div className="text-center text-sm">
																{subjectScore.score || '-'}
															</div>
														)}
													</TableCell>

													{/* 등급 선택 */}
													<TableCell>
														{isEditMode ? (
															<div className="flex flex-wrap gap-1 justify-center">
																{GRADE_OPTIONS[data.educationLevel].map((grade) => (
																	<Button
																		key={grade}
																		onClick={() => handleSubjectScoreUpdate(row.id, subjectScore.id, 'grade', grade)}
																		variant={subjectScore.grade === grade ? "default" : "outline"}
																		size="sm"
																		className="w-8 h-8 p-0 text-xs"
																	>
																		{grade}
																	</Button>
																))}
															</div>
														) : (
															<div className="text-center text-sm font-medium">
																{subjectScore.grade || '-'}
															</div>
														)}
													</TableCell>

													{/* 삭제 버튼 */}
													{isEditMode && (
														<TableCell>
															<div className="flex justify-center">
																<Button
																	onClick={() => handleDeleteSubject(row.id, subjectScore.id)}
																	variant="secondary"
																	size="sm"
																>
																	<Trash2 className="h-4 w-4" />
																</Button>
															</div>
														</TableCell>
													)}
												</TableRow>
											))}

											{/* 과목 추가 버튼 */}
											{isEditMode && (
												<TableRow>
													<TableCell colSpan={4} className="text-center py-4">
														<Button
															onClick={() => handleAddSubject(row.id)}
															variant="outline"
															size="sm"
															className="flex items-center space-x-2 mx-auto"
														>
															<Plus className="h-4 w-4" />
															<span>과목 추가</span>
														</Button>
													</TableCell>
												</TableRow>
											)}
										</TableBody>
									</Table>
								</div>

								{/* 모바일 카드 뷰 */}
								<div className="block md:hidden space-y-3">
									{row.subjectScores.map((subjectScore) => (
										<div key={subjectScore.id} className="border border-gray-200 rounded-lg p-3 bg-white space-y-3">
											{/* 과목명 */}
											<div>
												<div className="text-xs text-gray-500 mb-1">과목</div>
												{isEditMode ? (
													<Input
														value={subjectScore.subject}
														onChange={(e) => handleSubjectScoreUpdate(row.id, subjectScore.id, 'subject', e.target.value)}
														placeholder="과목명"
														className="h-8"
													/>
												) : (
													<div className="text-sm font-medium">{subjectScore.subject || '-'}</div>
												)}
											</div>

											{/* 점수 */}
											<div>
												<div className="text-xs text-gray-500 mb-1">점수</div>
												{isEditMode ? (
													<Input
														value={subjectScore.score}
														onChange={(e) => handleSubjectScoreUpdate(row.id, subjectScore.id, 'score', e.target.value)}
														placeholder="점수"
														className="h-8"
													/>
												) : (
													<div className="text-sm">{subjectScore.score || '-'}</div>
												)}
											</div>

											{/* 등급 */}
											<div>
												<div className="text-xs text-gray-500 mb-1">등급</div>
												{isEditMode ? (
													<div className="flex flex-wrap gap-1">
														{GRADE_OPTIONS[data.educationLevel].map((grade) => (
															<Button
																key={grade}
																onClick={() => handleSubjectScoreUpdate(row.id, subjectScore.id, 'grade', grade)}
																variant={subjectScore.grade === grade ? "default" : "outline"}
																size="sm"
																className="w-8 h-8 p-0 text-xs"
															>
																{grade}
															</Button>
														))}
													</div>
												) : (
													<div className="text-sm font-medium">{subjectScore.grade || '-'}</div>
												)}
											</div>

											{/* 작업 */}
											{isEditMode && (
												<div className="pt-2 border-t border-gray-200">
													<div className="text-xs text-gray-500 mb-1">작업</div>
													<Button
														onClick={() => handleDeleteSubject(row.id, subjectScore.id)}
														variant="secondary"
														size="sm"
														className="w-full"
													>
														<Trash2 className="h-4 w-4 mr-2" />
														과목 삭제
													</Button>
												</div>
											)}
										</div>
									))}

									{/* 과목 추가 버튼 - 모바일 */}
									{isEditMode && (
										<div className="pt-2">
											<Button
												onClick={() => handleAddSubject(row.id)}
												variant="outline"
												size="sm"
												className="w-full flex items-center justify-center space-x-2"
											>
												<Plus className="h-4 w-4" />
												<span>과목 추가</span>
											</Button>
										</div>
									)}
								</div>
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* 전략과목 선정하기 */}
			<Card className="mb-8">
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-green-500 text-white">
								<Target className="h-5 w-5" />
							</div>
							<div>
								<h3 className="text-lg font-semibold">전략과목 선정하기</h3>
								<p className="text-sm text-gray-500 font-normal">우선순위별로 전략과목을 선정해주세요</p>
							</div>
						</CardTitle>
						{isEditMode && (
							<Button
								onClick={handleAddStrategicSubject}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2"
							>
								<Plus className="h-4 w-4" />
								<span>과목 추가</span>
							</Button>
						)}
					</div>
				</CardHeader>
				<CardContent>
					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto">
						<Table>
							<TableHeader>
								<TableRow className="bg-gray-50">
									<TableHead className="text-center font-semibold min-w-[100px]">순위</TableHead>
									<TableHead className="text-center font-semibold min-w-[130px]">전략 과목</TableHead>
									<TableHead className="text-center font-semibold min-w-[120px]">과목명</TableHead>
									<TableHead className="text-center font-semibold min-w-[100px]">목표점수</TableHead>
									<TableHead className="text-center font-semibold min-w-[120px]">등급</TableHead>
									<TableHead className="text-center font-semibold min-w-[150px]">활용자료</TableHead>
									<TableHead className="text-center font-semibold min-w-[150px]">활용지원</TableHead>
									{isEditMode && (
										<TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
									)}
								</TableRow>
							</TableHeader>
							<TableBody>
								{data.strategicSubjects.map((row) => (
									<TableRow key={row.id} className="hover:bg-gray-50">
										{/* 순위 */}
										<TableCell>
											{isEditMode ? (
												<Select
													value={row.rank}
													onValueChange={(value: typeof row.rank) => handleStrategicSubjectUpdate(row.id, 'rank', value)}
												>
													<SelectTrigger>
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														{RANK_OPTIONS.map((rank) => (
															<SelectItem key={rank.value} value={rank.value}>
																{rank.label}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											) : (
												<div className="text-center text-sm font-medium">
													{row.rank}
												</div>
											)}
										</TableCell>

										{/* 전략 과목 */}
										<TableCell>
											{isEditMode ? (
												<Select
													value={row.subjectType}
													onValueChange={(value: typeof row.subjectType) => handleStrategicSubjectUpdate(row.id, 'subjectType', value)}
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
														const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === row.subjectType);
														return (
															<span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
																{type?.label || row.subjectType}
															</span>
														);
													})()}
												</div>
											)}
										</TableCell>

										{/* 과목명 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={row.subjectName}
													onChange={(e) => handleStrategicSubjectUpdate(row.id, 'subjectName', e.target.value)}
													placeholder="과목명"
													className="h-9"
												/>
											) : (
												<div className="text-center text-sm">
													{row.subjectName || '-'}
												</div>
											)}
										</TableCell>

										{/* 목표점수 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={row.targetScore}
													onChange={(e) => handleStrategicSubjectUpdate(row.id, 'targetScore', e.target.value)}
													placeholder="목표점수"
													className="text-center h-9"
												/>
											) : (
												<div className="text-center text-sm">
													{row.targetScore || '-'}
												</div>
											)}
										</TableCell>

										{/* 등급 */}
										<TableCell>
											{isEditMode ? (
												<div className="flex flex-wrap gap-1 justify-center">
													{GRADE_OPTIONS[data.educationLevel].map((grade) => (
														<Button
															key={grade}
															onClick={() => handleStrategicSubjectUpdate(row.id, 'grade', grade)}
															variant={row.grade === grade ? "default" : "outline"}
															size="sm"
															className="w-8 h-8 p-0 text-xs"
														>
															{grade}
														</Button>
													))}
												</div>
											) : (
												<div className="text-center text-sm font-medium">
													{row.grade || '-'}
												</div>
											)}
										</TableCell>

										{/* 활용자료 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={row.resources}
													onChange={(e) => handleStrategicSubjectUpdate(row.id, 'resources', e.target.value)}
													placeholder="활용자료"
													className="h-9"
												/>
											) : (
												<div className="text-sm">
													{row.resources || '-'}
												</div>
											)}
										</TableCell>

										{/* 활용지원 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={row.support}
													onChange={(e) => handleStrategicSubjectUpdate(row.id, 'support', e.target.value)}
													placeholder="활용지원"
													className="h-9"
												/>
											) : (
												<div className="text-sm">
													{row.support || '-'}
												</div>
											)}
										</TableCell>

										{/* 삭제 버튼 */}
										{isEditMode && (
											<TableCell>
												<Button
													onClick={() => handleDeleteStrategicSubject(row.id)}
													variant="secondary"
													size="sm"
													disabled={data.strategicSubjects.length <= 1}
												>
													<Trash2 className="h-4 w-4" />
												</Button>
											</TableCell>
										)}
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3">
						{data.strategicSubjects.map((row) => (
							<div key={row.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
								{/* 순위 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">순위</div>
									{isEditMode ? (
										<Select
											value={row.rank}
											onValueChange={(value: typeof row.rank) => handleStrategicSubjectUpdate(row.id, 'rank', value)}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{RANK_OPTIONS.map((rank) => (
													<SelectItem key={rank.value} value={rank.value}>
														{rank.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									) : (
										<div className="text-sm font-medium">{row.rank}</div>
									)}
								</div>

								{/* 전략 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">전략 과목</div>
									{isEditMode ? (
										<Select
											value={row.subjectType}
											onValueChange={(value: typeof row.subjectType) => handleStrategicSubjectUpdate(row.id, 'subjectType', value)}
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
												const type = SUBJECT_TYPE_OPTIONS.find(t => t.value === row.subjectType);
												return (
													<span className={`px-2 py-1 rounded text-xs ${type?.color || ''}`}>
														{type?.label || row.subjectType}
													</span>
												);
											})()}
										</div>
									)}
								</div>

								{/* 과목명 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">과목명</div>
									{isEditMode ? (
										<Input
											value={row.subjectName}
											onChange={(e) => handleStrategicSubjectUpdate(row.id, 'subjectName', e.target.value)}
											placeholder="과목명"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{row.subjectName || '-'}</div>
									)}
								</div>

								{/* 목표점수 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">목표점수</div>
									{isEditMode ? (
										<Input
											value={row.targetScore}
											onChange={(e) => handleStrategicSubjectUpdate(row.id, 'targetScore', e.target.value)}
											placeholder="목표점수"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{row.targetScore || '-'}</div>
									)}
								</div>

								{/* 등급 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">등급</div>
									{isEditMode ? (
										<div className="flex flex-wrap gap-1">
											{GRADE_OPTIONS[data.educationLevel].map((grade) => (
												<Button
													key={grade}
													onClick={() => handleStrategicSubjectUpdate(row.id, 'grade', grade)}
													variant={row.grade === grade ? "default" : "outline"}
													size="sm"
													className="w-8 h-8 p-0 text-xs"
												>
													{grade}
												</Button>
											))}
										</div>
									) : (
										<div className="text-sm font-medium">{row.grade || '-'}</div>
									)}
								</div>

								{/* 활용자료 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">활용자료</div>
									{isEditMode ? (
										<Input
											value={row.resources}
											onChange={(e) => handleStrategicSubjectUpdate(row.id, 'resources', e.target.value)}
											placeholder="활용자료"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{row.resources || '-'}</div>
									)}
								</div>

								{/* 활용지원 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">활용지원</div>
									{isEditMode ? (
										<Input
											value={row.support}
											onChange={(e) => handleStrategicSubjectUpdate(row.id, 'support', e.target.value)}
											placeholder="활용지원"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{row.support || '-'}</div>
									)}
								</div>

								{/* 삭제 버튼 */}
								{isEditMode && (
									<div className="pt-2 border-t border-border">
										<Button
											onClick={() => handleDeleteStrategicSubject(row.id)}
											variant="secondary"
											size="sm"
											className="w-full"
											disabled={data.strategicSubjects.length <= 1}
										>
											<Trash2 className="h-4 w-4 mr-2" />
											과목 삭제
										</Button>
									</div>
								)}
							</div>
						))}
					</div>

					{/* 기타 과목 및 점수 */}
					<div className="mt-6 border rounded-lg p-4 bg-gray-50">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<label className="text-sm font-medium text-gray-700 mb-2 block">기타 과목</label>
								{isEditMode ? (
									<Input
										value={data.otherSubjects}
										onChange={(e) => setData(prev => ({ ...prev, otherSubjects: e.target.value }))}
										placeholder="기타 과목을 입력하세요"
										className="h-9"
									/>
								) : (
									<div className="p-2 bg-white rounded border text-sm">
										{data.otherSubjects || '-'}
									</div>
								)}
							</div>

							<div>
								<label className="text-sm font-medium text-gray-700 mb-2 block">점수</label>
								{isEditMode ? (
									<Input
										value={data.totalScore}
										onChange={(e) => setData(prev => ({ ...prev, totalScore: e.target.value }))}
										placeholder="점수를 입력하세요"
										className="h-9"
									/>
								) : (
									<div className="p-2 bg-white rounded border text-sm">
										{data.totalScore || '-'}
									</div>
								)}
							</div>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* 예상 시험 범위 */}
			<Card className="mb-8">
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center space-x-3">
							<div className="p-2 rounded-lg bg-orange-500 text-white">
								<BookOpen className="h-5 w-5" />
							</div>
							<div>
								<h3 className="text-lg font-semibold">예상 시험 범위</h3>
								<p className="text-sm text-gray-500 font-normal">과목별 예상 시험 범위를 입력해주세요</p>
							</div>
						</CardTitle>
						{isEditMode && (
							<Button
								onClick={handleAddExamScope}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2"
							>
								<Plus className="h-4 w-4" />
								<span>과목 추가</span>
							</Button>
						)}
					</div>
				</CardHeader>
				<CardContent>
					{/* 데스크톱 테이블 뷰 */}
					<div className="hidden md:block overflow-x-auto">
						<Table>
							<TableHeader>
								<TableRow className="bg-gray-50">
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
								{data.examScopes.map((scope) => (
									<TableRow key={scope.id} className="hover:bg-gray-50">
										{/* 과목 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={scope.subject}
													onChange={(e) => handleExamScopeUpdate(scope.id, 'subject', e.target.value)}
													placeholder="과목명"
													className="h-9"
												/>
											) : (
												<div className="text-center text-sm font-medium">
													{scope.subject || '-'}
												</div>
											)}
										</TableCell>

										{/* 예상 범위 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={scope.scope}
													onChange={(e) => handleExamScopeUpdate(scope.id, 'scope', e.target.value)}
													placeholder="예: 1단원~3단원"
													className="h-9"
												/>
											) : (
												<div className="text-sm">
													{scope.scope || '-'}
												</div>
											)}
										</TableCell>

										{/* 개수(쪽) */}
										<TableCell>
											{isEditMode ? (
												<Input
													type="number"
													value={scope.count}
													onChange={(e) => {
														const value = e.target.value;
														handleExamScopeUpdate(scope.id, 'count', value === '' ? '' : parseInt(value) || '');
													}}
													placeholder="쪽 수"
													className="text-center h-9"
													min="0"
												/>
											) : (
												<div className="text-center text-sm">
													{scope.count ? `${scope.count}쪽` : '-'}
												</div>
											)}
										</TableCell>

										{/* 활용자료 */}
										<TableCell>
											{isEditMode ? (
												<Input
													value={scope.resources}
													onChange={(e) => handleExamScopeUpdate(scope.id, 'resources', e.target.value)}
													placeholder="교과서, 문제집 등"
													className="h-9"
												/>
											) : (
												<div className="text-sm">
													{scope.resources || '-'}
												</div>
											)}
										</TableCell>

										{/* 삭제 버튼 */}
										{isEditMode && (
											<TableCell>
												<Button
													onClick={() => handleDeleteExamScope(scope.id)}
													variant="secondary"
													size="sm"
												>
													<Trash2 className="h-4 w-4" />
												</Button>
											</TableCell>
										)}
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>

					{/* 모바일 카드 뷰 */}
					<div className="block md:hidden space-y-3">
						{data.examScopes.map((scope) => (
							<div key={scope.id} className="border border-border rounded-lg p-4 bg-white space-y-3">
								{/* 과목 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">과목</div>
									{isEditMode ? (
										<Input
											value={scope.subject}
											onChange={(e) => handleExamScopeUpdate(scope.id, 'subject', e.target.value)}
											placeholder="과목명"
											className="h-9"
										/>
									) : (
										<div className="text-sm font-medium">{scope.subject || '-'}</div>
									)}
								</div>

								{/* 예상 범위 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">예상 범위</div>
									{isEditMode ? (
										<Input
											value={scope.scope}
											onChange={(e) => handleExamScopeUpdate(scope.id, 'scope', e.target.value)}
											placeholder="예: 1단원~3단원"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{scope.scope || '-'}</div>
									)}
								</div>

								{/* 개수(쪽) */}
								<div>
									<div className="text-xs text-gray-500 mb-1">개수(쪽)</div>
									{isEditMode ? (
										<Input
											type="number"
											value={scope.count}
											onChange={(e) => {
												const value = e.target.value;
												handleExamScopeUpdate(scope.id, 'count', value === '' ? '' : parseInt(value) || '');
											}}
											placeholder="쪽 수"
											className="h-9"
											min="0"
										/>
									) : (
										<div className="text-sm">{scope.count ? `${scope.count}쪽` : '-'}</div>
									)}
								</div>

								{/* 활용자료 */}
								<div>
									<div className="text-xs text-gray-500 mb-1">활용자료</div>
									{isEditMode ? (
										<Input
											value={scope.resources}
											onChange={(e) => handleExamScopeUpdate(scope.id, 'resources', e.target.value)}
											placeholder="교과서, 문제집 등"
											className="h-9"
										/>
									) : (
										<div className="text-sm">{scope.resources || '-'}</div>
									)}
								</div>

								{/* 삭제 버튼 */}
								{isEditMode && (
									<div className="pt-2 border-t border-border">
										<Button
											onClick={() => handleDeleteExamScope(scope.id)}
											variant="secondary"
											size="sm"
											className="w-full"
										>
											<Trash2 className="h-4 w-4 mr-2" />
											과목 삭제
										</Button>
									</div>
								)}
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* 페이지 하단 네비게이션 버튼들 - hideNavigation이 true이면 숨김 */}
			{!hideNavigation && (
				<div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 mt-8">
					{/* 이전 버튼 */}
					<Button
						onClick={() => router.push('/self-observation')}
						variant="outline"
						className="flex items-center justify-center space-x-2 px-6 py-3 text-base font-medium"
					>
						<ArrowLeft className="h-5 w-5" />
						<span>자기 관찰 분석</span>
					</Button>

					{/* 다음 버튼 */}
					<Button
						onClick={() => router.push('/learning-roadmap')}
						className="flex items-center justify-center space-x-2 bg-green-600 hover:bg-green-700 px-8 py-3 text-base font-medium"
					>
						<span>다음 단계</span>
						<ArrowRight className="h-5 w-5" />
					</Button>
				</div>
			)}
		</div>
	);
}