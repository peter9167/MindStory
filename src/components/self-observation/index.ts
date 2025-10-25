export { default as SelfObservationManager } from './SelfObservationManager';
export { default as SelfObservationTable } from './SelfObservationTable';
export { default as StrategicSubjectSelection } from './StrategicSubjectSelection';
export { default as LearningRoadmap } from './LearningRoadmap';
export { default as MonthlyPlanning } from './MonthlyPlanning';
export type { ObservationRow } from './SelfObservationManager';

// StrategicSubjectSelection 관련 타입들 - 테이블 컴포넌트에서 import
export type { StrategicSubjectRow } from './tables/StrategicSubjectsTable';
export type { GradeRow as GradeData, SubjectScore, EducationLevel } from './tables/CurrentGradesTable';
export type { ExamScope } from './tables/ExamScopesTable';

// 레거시 타입 (호환성을 위해 유지)
export interface StrategicSubjectData {
  educationLevel: 'middle-high' | 'university';
  currentGrades: {
    rows: Array<{
      id: string;
      grade: string;
      semester: string;
      exam: string;
      subjectScores: Array<{
        id: string;
        subject: string;
        score: string;
        grade: string;
      }>;
    }>;
  };
  strategicSubjects: Array<{
    id: string;
    rank: '1순위' | '2순위';
    subjectType: '전략과목1' | '전략과목2' | '취약과목1' | '취약과목2' | '주요과목1' | '주요과목2';
    subjectName: string;
    targetScore: string;
    grade: string;
    resources: string;
    support: string;
  }>;
  otherSubjects: string;
  totalScore: string;
  examScopes: Array<{
    id: string;
    subject: string;
    scope: string;
    count: number | string;
    resources: string;
  }>;
}