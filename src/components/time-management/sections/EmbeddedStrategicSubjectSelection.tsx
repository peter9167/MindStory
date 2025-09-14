'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { 
  Target,
  BookOpen,
  Plus,
  Trash2,
  RotateCcw,
  Save,
  CheckCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { weeklyPlanRowsApi } from '@/lib/api/time-management';
// import { useAutoSave } from '@/hooks/useAutoSave';
// import AutoSaveIndicator from '../AutoSaveIndicator';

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

// 기타 과목 데이터 타입
export interface OtherSubject {
  id: string;
  subjectName: string;
  score: string;
  grade: string;
  note: string; // 비고
}

// 전략과목 선정 전체 데이터 타입
export interface StrategicSubjectData {
  educationLevel: EducationLevel;
  currentGrades: GradeData;
  strategicSubjects: StrategicSubjectRow[];
  otherSubjects: OtherSubject[];
  totalScore: string;
  examScopes: ExamScope[];
}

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

// 기본 기타 과목 생성 함수
const createDefaultOtherSubject = (): OtherSubject => ({
  id: `other-${Date.now()}-${Math.random()}`,
  subjectName: '',
  score: '',
  grade: '',
  note: ''
});

interface EmbeddedStrategicSubjectSelectionProps {
  isEditMode: boolean;
  onDataChange: (data: StrategicSubjectData) => void;
  sessionId: string;
  onManualSave?: () => Promise<void>;
  hasPendingChanges?: boolean;
  isAutoSaving?: boolean;
}

export default function EmbeddedStrategicSubjectSelection({ 
  isEditMode, 
  onDataChange,
  sessionId,
  onManualSave,
  hasPendingChanges = false,
  isAutoSaving = false
}: EmbeddedStrategicSubjectSelectionProps) {
  // 전체 데이터 상태
  const [data, setData] = useState<StrategicSubjectData>({
    educationLevel: 'middle-high', // 기본값은 중/고등학생
    currentGrades: DEFAULT_GRADES,
    strategicSubjects: [createDefaultStrategicSubjectRow()], // 기본 1개 행으로 시작
    otherSubjects: [createDefaultOtherSubject()], // 기본 1개 행으로 시작
    totalScore: '',
    examScopes: [createDefaultExamScope()] // 기본 1개 행으로 시작
  });

  // 로딩 상태
  const [isSaving, setIsSaving] = useState(false);

  // 자동 저장 훅 (무한 루프 방지용으로 주석 처리)
  // const autoSaveStatus = useAutoSave({
  //   data: data,
  //   saveFunction: async (data: StrategicSubjectData) => {
  //     // DB 저장 로직
  //     await handleSave();
  //   },
  //   enabled: isEditMode
  // });

  // DB에서 데이터 로드
  useEffect(() => {
    loadStrategicSubjectData();
  }, []);

  // 데이터 변경 시 부모에게 알림
  useEffect(() => {
    onDataChange(data);
  }, [data]); // onDataChange 의존성 제거로 무한 루프 방지

  const loadStrategicSubjectData = async () => {
    try {
      const planRows = await weeklyPlanRowsApi.getAll(sessionId);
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
        
        // 기타 과목 데이터 로드 (기존 형태와 새 형태 모두 지원)
        const otherSubjectsInfo = planRows.find(row => 
          row.weekLabel === 'STRATEGY_OTHERS' || row.weekLabel === 'STRATEGY_OTHER_SUBJECTS'
        );
        if (otherSubjectsInfo) {
          try {
            const otherSubjectsData = JSON.parse(otherSubjectsInfo.monday || '[]');
            // 압축된 형태인지 확인하고 변환
            if (otherSubjectsData.length > 0 && otherSubjectsData[0].i) {
              // 압축된 데이터 형태를 일반 형태로 변환
              loadedData.otherSubjects = otherSubjectsData.map((item: any) => ({
                id: item.i,
                subjectName: item.n || '',
                score: item.s || '',
                grade: item.g || '',
                note: item.t || ''
              }));
            } else {
              // 일반 형태 데이터
              loadedData.otherSubjects = otherSubjectsData;
            }
          } catch (error) {
            console.error('기타 과목 데이터 파싱 실패:', error);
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
    }
  };

  /**
   * 수동 저장 함수
   */
  const handleManualSave = async () => {
    if (!onManualSave) return;
    
    setIsSaving(true);
    try {
      await onManualSave();
      toast.success('전략과목 선정이 저장되었습니다!');
    } catch (error) {
      console.error('수동 저장 실패:', error);
      toast.error('저장에 실패했습니다.');
    } finally {
      setIsSaving(false);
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
   * 기타 과목 업데이트
   */
  const handleOtherSubjectUpdate = useCallback((subjectId: string, field: keyof OtherSubject, value: string) => {
    setData(prev => ({
      ...prev,
      otherSubjects: prev.otherSubjects.map(subject => 
        subject.id === subjectId ? { ...subject, [field]: value } : subject
      )
    }));
  }, []);

  /**
   * 기타 과목 추가
   */
  const handleAddOtherSubject = useCallback(() => {
    const newSubject = createDefaultOtherSubject();
    setData(prev => ({
      ...prev,
      otherSubjects: [...prev.otherSubjects, newSubject]
    }));
  }, []);

  /**
   * 기타 과목 삭제
   */
  const handleDeleteOtherSubject = useCallback((subjectId: string) => {
    setData(prev => ({
      ...prev,
      otherSubjects: prev.otherSubjects.filter(subject => subject.id !== subjectId)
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
      })),
      otherSubjects: prev.otherSubjects.map(subject => ({
        ...subject,
        grade: '' // 기타 과목 등급도 초기화
      }))
    }));
  }, []);

  /**
   * 중학생 2학년 테스트 데이터로 채우기
   */
  const handleFillTestData = useCallback(() => {
    const testData: StrategicSubjectData = {
      educationLevel: 'middle-high',
      totalScore: '385/500',
      currentGrades: {
        rows: [
          {
            id: `grade-${Date.now()}-1`,
            grade: '2학년',
            semester: '1학기',
            exam: '중간고사',
            subjectScores: [
              { id: `score-${Date.now()}-1`, subject: '국어', score: '82', grade: '3등급' },
              { id: `score-${Date.now()}-2`, subject: '수학', score: '68', grade: '4등급' },
              { id: `score-${Date.now()}-3`, subject: '영어', score: '71', grade: '4등급' },
              { id: `score-${Date.now()}-4`, subject: '사회', score: '89', grade: '2등급' },
              { id: `score-${Date.now()}-5`, subject: '과학', score: '75', grade: '3등급' }
            ]
          }
        ]
      },
      strategicSubjects: [
        {
          id: `strategic-${Date.now()}-1`,
          rank: '1순위',
          subjectType: '전략과목1',
          subjectName: '수학',
          targetScore: '80점 이상 (3등급)',
          grade: '4등급 → 3등급',
          resources: '개념원리 교재, 수학의 정석, 수학학원, 온라인 강의',
          support: '수학학원 선생님, 수학 우수 친구 스터디 그룹'
        },
        {
          id: `strategic-${Date.now()}-2`,
          rank: '2순위',
          subjectType: '전략과목2',
          subjectName: '영어',
          targetScore: '78점 이상 (3등급)',
          grade: '4등급 → 3등급',
          resources: '영문법 완전정복, 워드마스터, 영어학원, 영어 원서',
          support: '영어학원 선생님, 원어민 선생님과의 상담'
        }
      ],
      otherSubjects: [
        {
          id: `other-${Date.now()}-1`,
          subjectName: '국어',
          score: '82',
          grade: '3등급',
          note: '현재 등급 유지, 문학 부분 보완 필요'
        },
        {
          id: `other-${Date.now()}-2`,
          subjectName: '사회',
          score: '89',
          grade: '2등급',
          note: '현재 등급 유지, 꾸준한 학습으로 1등급 도전'
        },
        {
          id: `other-${Date.now()}-3`,
          subjectName: '과학',
          score: '75',
          grade: '3등급',
          note: '현재 등급 유지, 물리 파트 집중 보완'
        }
      ],
      examScopes: [
        {
          id: `exam-${Date.now()}-1`,
          subject: '수학',
          scope: '함수와 그래프 (1차, 2차 함수), 기하 (닮음과 비례)',
          count: '약 15-20문제',
          resources: '교과서 122-180쪽, 문제집 3-4단원'
        },
        {
          id: `exam-${Date.now()}-2`,
          subject: '영어',
          scope: 'Lesson 3-4 (독해), 문법(현재완료, 수동태), 어휘',
          count: '약 25-30문제',
          resources: '교과서 40-80쪽, 문법서 5-6단원, 단어장 300-500번'
        },
        {
          id: `exam-${Date.now()}-3`,
          subject: '국어',
          scope: '문학: 현대소설 2편, 고전시가 3편, 비문학: 설명문',
          count: '약 20-25문제',
          resources: '교과서 60-120쪽, 문학 작품집'
        },
        {
          id: `exam-${Date.now()}-4`,
          subject: '과학',
          scope: '물리: 힘과 운동, 화학: 물질의 구성과 변화',
          count: '약 18-22문제',
          resources: '교과서 80-140쪽, 실험 관찰 보고서'
        },
        {
          id: `exam-${Date.now()}-5`,
          subject: '사회',
          scope: '한국사: 조선시대 후기, 지리: 기후와 식생',
          count: '약 20-25문제',
          resources: '교과서 100-160쪽, 지도책, 연표'
        }
      ]
    };

    setData(testData);
    toast.success('중학생 2학년 전략과목 테스트 데이터가 입력되었습니다.');
  }, []);

  /**
   * 전체 데이터 저장 (무한 루프 방지용으로 주석 처리)
   */
  /*
  const handleSave = useCallback(async () => {
    try {
      // 데이터 크기 검증 (1MB 제한)
      const MAX_JSON_SIZE = 1024 * 1024; // 1MB
      const dataSize = JSON.stringify(data).length;
      
      if (dataSize > MAX_JSON_SIZE) {
        console.warn(`데이터 크기가 너무 큽니다: ${dataSize} bytes`);
        toast.error('입력된 데이터가 너무 많습니다. 일부 데이터를 줄여주세요.');
        return;
      }
      
      // 1. 기존 전략과목 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll(sessionId);
      const strategyRows = existingRows.filter(row => row.weekLabel.startsWith('STRATEGY_'));
      
      for (const row of strategyRows) {
        try {
          await weeklyPlanRowsApi.delete(row.id);
        } catch (deleteError) {
          console.error(`기존 전략과목 행 삭제 실패 (${row.weekLabel}):`, deleteError);
        }
      }

      // 2. 기본 정보 저장
      const basicData = {
        educationLevel: data.educationLevel,
        totalScore: data.totalScore
      };
      
      await weeklyPlanRowsApi.create({
        sessionId: sessionId,
        weekLabel: 'STRATEGY_BASIC',
        monday: JSON.stringify(basicData),
        tuesday: '',
        wednesday: '',
        thursday: '',
        friday: '',
        saturday: '',
        sunday: ''
      });

      // 3. 현재 내신 성적 저장
      // 빈 데이터 제거하여 크기 최적화
      const cleanedGrades = {
        rows: data.currentGrades.rows.map(row => ({
          ...row,
          subjectScores: row.subjectScores.filter(score => 
            score.subject?.trim() || score.score?.trim() || score.grade?.trim()
          )
        })).filter(row => 
          row.grade?.trim() || row.semester?.trim() || row.exam?.trim() || row.subjectScores.length > 0
        )
      };

      if (cleanedGrades.rows.length > 0) {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'STRATEGY_GRADES',
          monday: JSON.stringify(cleanedGrades),
          tuesday: '',
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
      }

      // 4. 전략과목 데이터 저장
      // 빈 데이터 제거하여 크기 최적화
      const cleanedStrategicSubjects = data.strategicSubjects.filter(subject => 
        subject.subjectName?.trim() || subject.targetScore?.trim() || 
        subject.grade?.trim() || subject.resources?.trim() || subject.support?.trim()
      );

      if (cleanedStrategicSubjects.length > 0) {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'STRATEGY_SUBJECTS',
          monday: JSON.stringify(cleanedStrategicSubjects),
          tuesday: '',
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
      }

      // 5. 기타 과목 저장
      // JSON 데이터 크기를 줄이기 위해 불필요한 빈 필드 제거
      const cleanedOtherSubjects = data.otherSubjects.map(subject => {
        const cleaned: any = { id: subject.id };
        if (subject.subjectName?.trim()) cleaned.subjectName = subject.subjectName.trim();
        if (subject.score?.trim()) cleaned.score = subject.score.trim();
        if (subject.grade?.trim()) cleaned.grade = subject.grade.trim();
        if (subject.note?.trim()) cleaned.note = subject.note.trim();
        return cleaned;
      }).filter(subject => 
        // 빈 항목은 제외 (ID만 있는 경우)
        Object.keys(subject).length > 1
      );

      if (cleanedOtherSubjects.length > 0) {
        try {
          const jsonData = JSON.stringify(cleanedOtherSubjects);
          console.log(`기타 과목 데이터 크기: ${jsonData.length} bytes`);
          
          await weeklyPlanRowsApi.create({
            sessionId: sessionId,
            weekLabel: 'STRATEGY_OTHERS',
            monday: jsonData,
            tuesday: '',
            wednesday: '',
            thursday: '',
            friday: '',
            saturday: '',
            sunday: ''
          });
        } catch (saveError) {
          console.error('기타 과목 저장 실패:', saveError);
          // 데이터 크기가 너무 큰 경우 압축 시도
          if (saveError.message?.includes('too long') || saveError.message?.includes('column')) {
            console.warn('데이터가 너무 커서 압축된 버전으로 재시도');
            const compressedData = cleanedOtherSubjects.map(subject => ({
              i: subject.id,
              n: subject.subjectName || '',
              s: subject.score || '',
              g: subject.grade || '',
              t: subject.note || ''
            }));
            
            await weeklyPlanRowsApi.create({
              sessionId: sessionId,
              weekLabel: 'STRATEGY_OTHERS',
              monday: JSON.stringify(compressedData),
              tuesday: '',
              wednesday: '',
              thursday: '',
              friday: '',
              saturday: '',
              sunday: ''
            });
          } else {
            throw saveError;
          }
        }
      }

      // 6. 예상 시험 범위 저장
      // 빈 데이터 제거하여 크기 최적화
      const cleanedExamScopes = data.examScopes.filter(scope => 
        scope.subject?.trim() || scope.scope?.trim() || scope.count || scope.resources?.trim()
      );

      if (cleanedExamScopes.length > 0) {
        await weeklyPlanRowsApi.create({
          sessionId: sessionId,
          weekLabel: 'STRATEGY_EXAMS',
          monday: JSON.stringify(cleanedExamScopes),
          tuesday: '',
          wednesday: '',
          thursday: '',
          friday: '',
          saturday: '',
          sunday: ''
        });
      }

      console.log('전략과목 데이터 저장 완료');
      
    } catch (error) {
      console.error('전략과목 데이터 저장 실패:', error);
      
      // 디버깅을 위한 데이터 크기 로깅
      try {
        const dataSize = JSON.stringify(data).length;
        const otherSubjectsSize = JSON.stringify(data.otherSubjects).length;
        const currentGradesSize = JSON.stringify(data.currentGrades).length;
        const strategicSubjectsSize = JSON.stringify(data.strategicSubjects).length;
        const examScopesSize = JSON.stringify(data.examScopes).length;
        
        console.log('데이터 크기 정보:', {
          totalSize: dataSize,
          otherSubjectsSize,
          currentGradesSize,
          strategicSubjectsSize,
          examScopesSize
        });
      } catch (debugError) {
        console.error('데이터 크기 측정 실패:', debugError);
      }
      
      throw error;
    }
  }, [data]);
  */

  /**
   * 데이터 초기화
   */
  const handleReset = useCallback(async () => {
    if (!window.confirm('모든 전략과목 데이터를 삭제하시겠습니까?')) {
      return;
    }
    
    try {
      // 1. DB에서 전략과목 데이터 삭제
      const existingRows = await weeklyPlanRowsApi.getAll(sessionId);
      const strategyRows = existingRows.filter(row => row.weekLabel.startsWith('STRATEGY_'));
      
      for (const row of strategyRows) {
        await weeklyPlanRowsApi.delete(row.id);
      }

      // 2. 로컬 상태 초기화
      setData({
        educationLevel: 'middle-high',
        currentGrades: DEFAULT_GRADES,
        strategicSubjects: [createDefaultStrategicSubjectRow()],
        otherSubjects: [createDefaultOtherSubject()],
        totalScore: '',
        examScopes: [createDefaultExamScope()]
      });
      
      toast.success('전략과목 데이터가 초기화되었습니다.');
    } catch (error) {
      console.error('데이터 초기화 실패:', error);
      toast.error('초기화에 실패했습니다.');
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* 현재 내신 성적 */}
      <Card>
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
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {isEditMode && (
                <div className="flex items-center space-x-2">
                  {/* 임시 주석 처리 */}
                  {/* <Button
                    onClick={handleFillTestData}
                    variant="outline"
                    size="sm"
                    className="bg-purple-50 hover:bg-purple-100 text-purple-600 border-purple-200"
                  >
                    중2 데이터로 채우기
                  </Button> */}
                  <Button
                    onClick={handleAddGradeRow}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>시험 추가</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {data.currentGrades.rows.map((row) => (
              <div key={row.id} className="border rounded-lg p-4 bg-gray-50">
                {/* 학년/학기/시험/교육단계 정보 입력 */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center flex-wrap gap-4">
                    {isEditMode ? (
                      <>
                        <div className="flex items-center space-x-2">
                          <label className="text-sm font-medium">학년:</label>
                          <Input
                            value={row.grade}
                            onChange={(e) => handleGradeRowUpdate(row.id, 'grade', e.target.value)}
                            placeholder="1"
                            className="w-16 h-8 text-center"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <label className="text-sm font-medium">학기:</label>
                          <Input
                            value={row.semester}
                            onChange={(e) => handleGradeRowUpdate(row.id, 'semester', e.target.value)}
                            placeholder="1"
                            className="w-16 h-8 text-center"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <label className="text-sm font-medium">시험:</label>
                          <Input
                            value={row.exam}
                            onChange={(e) => handleGradeRowUpdate(row.id, 'exam', e.target.value)}
                            placeholder="중간고사"
                            className="w-24 h-8 text-center"
                          />
                        </div>
                        <div className="flex items-center space-x-2">
                          <label className="text-sm font-medium">교육단계:</label>
                          <Select
                            value={data.educationLevel}
                            onValueChange={(value: EducationLevel) => handleEducationLevelChange(value)}
                          >
                            <SelectTrigger className="w-32 h-8">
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
                      </>
                    ) : (
                      <div className="flex items-center flex-wrap gap-4 text-sm font-medium">
                        <span>{row.grade}학년</span>
                        <span>{row.semester}학기</span>
                        <span>{row.exam}</span>
                        <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs">
                          {EDUCATION_LEVELS.find(level => level.value === data.educationLevel)?.label}
                        </span>
                      </div>
                    )}
                  </div>
                  {isEditMode && data.currentGrades.rows.length > 1 && (
                    <Button
                      onClick={() => handleDeleteGradeRow(row.id)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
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

                {/* 과목별 성적 테이블 */}
                <div className="overflow-x-auto">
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
                                className="h-8"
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
                              <div className="text-center text-sm font-medium">
                                {subjectScore.grade || '-'}
                              </div>
                            )}
                          </TableCell>
                          
                          {/* 삭제 버튼 */}
                          {isEditMode && (
                            <TableCell>
                              <Button
                                onClick={() => handleDeleteSubject(row.id, subjectScore.id)}
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                disabled={row.subjectScores.length <= 1}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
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
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 전략과목 선정하기 */}
      <Card>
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
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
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
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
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
                          className="h-9 text-center"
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
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">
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
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {row.support || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => handleDeleteStrategicSubject(row.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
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
        </CardContent>
      </Card>

      {/* 기타 과목 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-purple-500 text-white">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">기타 과목</h3>
                <p className="text-sm text-gray-500 font-normal">전략과목 외의 다른 과목들을 입력해주세요</p>
              </div>
            </CardTitle>
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
              {isEditMode && (
                <Button
                  onClick={handleAddOtherSubject}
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
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="text-center font-semibold min-w-[120px]">과목명</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">점수</TableHead>
                  <TableHead className="text-center font-semibold min-w-[100px]">등급</TableHead>
                  <TableHead className="text-center font-semibold min-w-[150px]">비고</TableHead>
                  {isEditMode && (
                    <TableHead className="text-center font-semibold min-w-[80px]">작업</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.otherSubjects.map((subject) => (
                  <TableRow key={subject.id} className="hover:bg-gray-50">
                    {/* 과목명 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={subject.subjectName}
                          onChange={(e) => handleOtherSubjectUpdate(subject.id, 'subjectName', e.target.value)}
                          placeholder="과목명"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm font-medium">
                          {subject.subjectName || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 점수 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={subject.score}
                          onChange={(e) => handleOtherSubjectUpdate(subject.id, 'score', e.target.value)}
                          placeholder="점수"
                          className="text-center h-9"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {subject.score || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 등급 */}
                    <TableCell>
                      {isEditMode ? (
                        <div className="flex flex-wrap gap-1">
                          {GRADE_OPTIONS[data.educationLevel].map((grade) => (
                            <Button
                              key={grade}
                              onClick={() => handleOtherSubjectUpdate(subject.id, 'grade', grade)}
                              variant={subject.grade === grade ? "default" : "outline"}
                              size="sm"
                              className="w-8 h-8 p-0 text-xs"
                            >
                              {grade}
                            </Button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-sm font-medium">
                          {subject.grade || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 비고 */}
                    <TableCell>
                      {isEditMode ? (
                        <Input
                          value={subject.note}
                          onChange={(e) => handleOtherSubjectUpdate(subject.id, 'note', e.target.value)}
                          placeholder="비고"
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {subject.note || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => handleDeleteOtherSubject(subject.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={data.otherSubjects.length <= 1}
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
        </CardContent>
      </Card>

      {/* 예상 시험 범위 */}
      <Card>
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
            <div className="flex items-center space-x-3">
              {/* 저장 상태 표시 */}
              {hasPendingChanges && (
                <div className="flex items-center gap-2 px-2 py-1 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700">
                  <div className="h-2 w-2 bg-yellow-500 rounded-full" />
                  <span>저장 대기 중</span>
                </div>
              )}
              
              {isAutoSaving && (
                <div className="flex items-center gap-2 px-2 py-1 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                  <div className="animate-spin rounded-full h-3 w-3 border border-blue-600 border-t-transparent" />
                  <span>자동 저장 중...</span>
                </div>
              )}
              
              {/* 수동 저장 버튼 - 항상 표시 */}
              {isEditMode && onManualSave && (
                <Button
                  onClick={handleManualSave}
                  disabled={isSaving || isAutoSaving}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border border-blue-600 border-t-transparent" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSaving ? '저장 중...' : '저장'}</span>
                </Button>
              )}
              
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
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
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
                          className="h-9 text-center"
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
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">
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
                          className="h-9 text-center"
                        />
                      ) : (
                        <div className="text-center text-sm">
                          {scope.resources || '-'}
                        </div>
                      )}
                    </TableCell>
                    
                    {/* 삭제 버튼 */}
                    {isEditMode && (
                      <TableCell>
                        <Button
                          onClick={() => handleDeleteExamScope(scope.id)}
                          variant="outline"
                          size="sm"
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          disabled={data.examScopes.length <= 1}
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
        </CardContent>
      </Card>
    </div>
  );
}