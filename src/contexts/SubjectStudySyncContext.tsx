'use client';

import type { SubjectStudy, RoadmapOtherPlan } from '@/lib/api/learning-roadmap';
import type { StudyPlan } from '@/lib/api/project-planning';
import React, { createContext, useContext, useCallback, useRef } from 'react';

/**
 * SubjectStudy 이벤트 타입 정의
 * 학습 로드맵 → 월간 계획 수립 실시간 연동 (순방향)
 */
export type SubjectStudyEvent =
	| { type: 'ADD'; subjectStudy: SubjectStudy }
	| { type: 'UPDATE'; id: string; subjectStudy: Partial<SubjectStudy> }
	| { type: 'DELETE'; id: string };

/**
 * RoadmapOtherPlan 이벤트 타입 정의
 * 학습 로드맵 → 월간 계획 수립 실시간 연동 (순방향)
 */
export type RoadmapOtherPlanEvent =
	| { type: 'ADD'; otherPlan: RoadmapOtherPlan }
	| { type: 'UPDATE'; id: string; otherPlan: Partial<RoadmapOtherPlan> }
	| { type: 'DELETE'; id: string };

/**
 * StudyPlan 이벤트 타입 정의
 * 학습 계획 ↔ 학습 로드맵 최초 생성 시 연동
 */
export type StudyPlanEvent =
	| { type: 'ADD'; studyPlan: StudyPlan }
	| { type: 'DELETE'; id: string };

/**
 * 이벤트 리스너 타입
 */
type SubjectStudyEventListener = (event: SubjectStudyEvent) => void;
type RoadmapOtherPlanEventListener = (event: RoadmapOtherPlanEvent) => void;
type StudyPlanEventListener = (event: StudyPlanEvent) => void;

interface SubjectStudySyncContextType {
	// 학습 로드맵 → 월간 계획 수립 (순방향만 지원)
	emitSubjectStudyEvent: (event: SubjectStudyEvent) => void;
	emitRoadmapOtherPlanEvent: (event: RoadmapOtherPlanEvent) => void;
	subscribeToSubjectStudyEvents: (listener: SubjectStudyEventListener) => () => void;
	subscribeToRoadmapOtherPlanEvents: (listener: RoadmapOtherPlanEventListener) => () => void;

	// 학습 계획 ↔ 학습 로드맵 (최초 생성 시에만 연동)
	emitStudyPlanEvent: (event: StudyPlanEvent) => void;
	subscribeToStudyPlanEvents: (listener: StudyPlanEventListener) => () => void;
}

const SubjectStudySyncContext = createContext<SubjectStudySyncContextType | undefined>(undefined);

/**
 * SubjectStudy → MonthlyPlanning 실시간 동기화 Provider (순방향만)
 * StudyPlan ↔ SubjectStudy 최초 생성 시 연동
 */
export function SubjectStudySyncProvider({ children }: { children: React.ReactNode }) {
	const subjectStudyListeners = useRef<Set<SubjectStudyEventListener>>(new Set());
	const roadmapOtherPlanListeners = useRef<Set<RoadmapOtherPlanEventListener>>(new Set());
	const studyPlanListeners = useRef<Set<StudyPlanEventListener>>(new Set());

	// ========== 학습 로드맵 → 월간 계획 (순방향) ==========

	/**
	 * SubjectStudy 이벤트 발행
	 */
	const emitSubjectStudyEvent = useCallback((event: SubjectStudyEvent) => {
		subjectStudyListeners.current.forEach(listener => {
			try {
				listener(event);
			} catch (error) {
				console.error('SubjectStudy event listener error:', error);
			}
		});
	}, []);

	/**
	 * RoadmapOtherPlan 이벤트 발행
	 */
	const emitRoadmapOtherPlanEvent = useCallback((event: RoadmapOtherPlanEvent) => {
		roadmapOtherPlanListeners.current.forEach(listener => {
			try {
				listener(event);
			} catch (error) {
				console.error('RoadmapOtherPlan event listener error:', error);
			}
		});
	}, []);

	/**
	 * SubjectStudy 이벤트 구독
	 */
	const subscribeToSubjectStudyEvents = useCallback((listener: SubjectStudyEventListener) => {
		subjectStudyListeners.current.add(listener);

		return () => {
			subjectStudyListeners.current.delete(listener);
		};
	}, []);

	/**
	 * RoadmapOtherPlan 이벤트 구독
	 */
	const subscribeToRoadmapOtherPlanEvents = useCallback((listener: RoadmapOtherPlanEventListener) => {
		roadmapOtherPlanListeners.current.add(listener);

		return () => {
			roadmapOtherPlanListeners.current.delete(listener);
		};
	}, []);

	// ========== 학습 계획 ↔ 학습 로드맵 (최초 생성 시만) ==========

	/**
	 * StudyPlan 이벤트 발행
	 */
	const emitStudyPlanEvent = useCallback((event: StudyPlanEvent) => {
		studyPlanListeners.current.forEach(listener => {
			try {
				listener(event);
			} catch (error) {
				console.error('StudyPlan event listener error:', error);
			}
		});
	}, []);

	/**
	 * StudyPlan 이벤트 구독
	 */
	const subscribeToStudyPlanEvents = useCallback((listener: StudyPlanEventListener) => {
		studyPlanListeners.current.add(listener);

		return () => {
			studyPlanListeners.current.delete(listener);
		};
	}, []);

	const value: SubjectStudySyncContextType = {
		emitSubjectStudyEvent,
		emitRoadmapOtherPlanEvent,
		subscribeToSubjectStudyEvents,
		subscribeToRoadmapOtherPlanEvents,
		emitStudyPlanEvent,
		subscribeToStudyPlanEvents,
	};

	return (
		<SubjectStudySyncContext.Provider value={value}>
			{children}
		</SubjectStudySyncContext.Provider>
	);
}

/**
 * SubjectStudy 동기화 Hook
 */
export function useSubjectStudySync() {
	const context = useContext(SubjectStudySyncContext);
	if (!context) {
		throw new Error('useSubjectStudySync must be used within SubjectStudySyncProvider');
	}
	return context;
}
