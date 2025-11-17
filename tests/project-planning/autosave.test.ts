/**
 * 프로젝트 계획 수립 Auto-save 검증 테스트
 *
 * 테스트 범위:
 * 1. Auto-save 타이밍 검증 (1초 debounce)
 * 2. UUID 일관성 검증
 * 3. Upsert 패턴 동작 확인
 * 4. 검증 메시지 형식 확인
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';

// API 모듈
import {
  createDefaultProjectBasicInfo,
  createDefaultProjectGoal,
  createDefaultStudyPlan,
  createDefaultOtherPlan,
  validateProjectBasicInfo,
  validateProjectGoals,
  validateStudyPlans,
  validateOtherPlans,
} from '@/lib/api/project-planning';

// useAutoSave 훅
import { useAutoSave } from '@/hooks/useAutoSave';

// Mock fetch
global.fetch = vi.fn();

describe('프로젝트 계획 수립 Auto-save 검증', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('1. 클라이언트 UUID 생성 검증', () => {
    it('createDefaultProjectBasicInfo - 실제 UUID 생성', () => {
      const item = createDefaultProjectBasicInfo();

      expect(item.id).toBeDefined();
      expect(uuidValidate(item.id)).toBe(true);
      expect(item.id).not.toMatch(/^temp-/);
    });

    it('createDefaultProjectGoal - 실제 UUID 생성', () => {
      const item = createDefaultProjectGoal();

      expect(item.id).toBeDefined();
      expect(uuidValidate(item.id)).toBe(true);
      expect(item.id).not.toMatch(/^temp-/);
    });

    it('createDefaultStudyPlan - 실제 UUID 생성', () => {
      const item = createDefaultStudyPlan();

      expect(item.id).toBeDefined();
      expect(uuidValidate(item.id)).toBe(true);
      expect(item.id).not.toMatch(/^temp-/);
    });

    it('createDefaultOtherPlan - 실제 UUID 생성', () => {
      const item = createDefaultOtherPlan();

      expect(item.id).toBeDefined();
      expect(uuidValidate(item.id)).toBe(true);
      expect(item.id).not.toMatch(/^temp-/);
    });

    it('여러 항목 생성 시 UUID 중복 없음', () => {
      const items = Array.from({ length: 100 }, () => createDefaultProjectGoal());
      const ids = items.map(item => item.id);
      const uniqueIds = new Set(ids);

      expect(uniqueIds.size).toBe(100);
    });
  });

  describe('2. 검증 함수 - ValidationResult 형식 확인', () => {
    describe('validateProjectBasicInfo', () => {
      it('빈 데이터 - hasData: false, isValid: false', () => {
        const result = validateProjectBasicInfo({
          id: uuidv4(),
          projectName: '',
          strategy: ''
        });

        expect(result).toMatchObject({
          hasData: false,
          isValid: false,
          missingItems: expect.arrayContaining([
            '프로젝트명이 비어있습니다'
          ])
        });
      });

      it('프로젝트명만 입력 - hasData: true, isValid: false', () => {
        const result = validateProjectBasicInfo({
          id: uuidv4(),
          projectName: '프로젝트 A',
          strategy: ''
        });

        expect(result).toMatchObject({
          hasData: true,
          isValid: false,
          missingItems: expect.arrayContaining([
            '전략이 비어있습니다'
          ])
        });
      });

      it('모두 입력 - hasData: true, isValid: true', () => {
        const result = validateProjectBasicInfo({
          id: uuidv4(),
          projectName: '프로젝트 A',
          strategy: '전략 A'
        });

        expect(result).toMatchObject({
          hasData: true,
          isValid: true,
          missingItems: []
        });
      });
    });

    describe('validateProjectGoals', () => {
      it('빈 배열 - hasData: false, isValid: false', () => {
        const result = validateProjectGoals([]);

        expect(result).toMatchObject({
          hasData: false,
          isValid: false,
          missingItems: []
        });
      });

      it('불완전한 목표 - hasData: true, isValid: false', () => {
        const result = validateProjectGoals([
          {
            id: uuidv4(),
            category: '',
            goal: '목표 A',
            confirmed: false
          },
          {
            id: uuidv4(),
            category: '카테고리 B',
            goal: '',
            confirmed: false
          }
        ]);

        expect(result).toMatchObject({
          hasData: true,
          isValid: false
        });
        expect(result.missingItems).toContain('1번째 목표: 카테고리가 비어있습니다');
        expect(result.missingItems).toContain('2번째 목표: 목표가 비어있습니다');
      });

      it('완전한 목표 - hasData: true, isValid: true', () => {
        const result = validateProjectGoals([
          {
            id: uuidv4(),
            category: '카테고리 A',
            goal: '목표 A',
            confirmed: false
          }
        ]);

        expect(result).toMatchObject({
          hasData: true,
          isValid: true,
          missingItems: []
        });
      });
    });

    describe('validateStudyPlans', () => {
      it('필수 필드 누락 - 메시지 형식 확인', () => {
        const result = validateStudyPlans([
          {
            id: uuidv4(),
            subject: '',
            learningContent: '',
            targetGoal: '목표',
            resources: '자원',
            expectedHours: 10,
            confirmed: false
          }
        ]);

        expect(result.isValid).toBe(false);
        expect(result.missingItems).toContain('1번째 계획: 과목이 비어있습니다');
        expect(result.missingItems).toContain('1번째 계획: 학습 내용이 비어있습니다');
      });

      it('모든 필드 입력 - 검증 통과', () => {
        const result = validateStudyPlans([
          {
            id: uuidv4(),
            subject: '수학',
            learningContent: '미적분',
            targetGoal: '100점',
            resources: '교과서',
            expectedHours: 20,
            confirmed: false
          }
        ]);

        expect(result).toMatchObject({
          hasData: true,
          isValid: true,
          missingItems: []
        });
      });
    });

    describe('validateOtherPlans', () => {
      it('날짜 검증 - 시작일이 종료일보다 늦음', () => {
        const result = validateOtherPlans([
          {
            id: uuidv4(),
            planContent: '계획 A',
            expectedPeriodStartDate: '2024-12-31',
            expectedPeriodEndDate: '2024-01-01',
            confirmed: false
          }
        ]);

        expect(result.isValid).toBe(false);
        expect(result.missingItems).toContain('1번째 계획: 시작일이 종료일보다 늦습니다');
      });

      it('날짜 검증 - 정상 범위', () => {
        const result = validateOtherPlans([
          {
            id: uuidv4(),
            planContent: '계획 A',
            expectedPeriodStartDate: '2024-01-01',
            expectedPeriodEndDate: '2024-12-31',
            confirmed: false
          }
        ]);

        expect(result).toMatchObject({
          hasData: true,
          isValid: true,
          missingItems: []
        });
      });

      it('날짜 문자열 비교 - YYYY-MM-DD 형식', () => {
        const start = '2024-01-15';
        const end = '2024-12-20';

        expect(start < end).toBe(true);
        expect('2024-12-31' > '2024-01-01').toBe(true);
        expect('2024-06-15' === '2024-06-15').toBe(true);
      });
    });
  });

  describe('3. Auto-save 타이밍 검증', () => {
    it('데이터 변경 후 1초 뒤 자동 저장', async () => {
      const mockSaveData = vi.fn().mockResolvedValue(undefined);
      const mockLoadData = vi.fn().mockResolvedValue([]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData,
          debounceMs: 1000
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // 항목 추가
      act(() => {
        result.current.addItem();
      });

      // 즉시는 저장되지 않음
      expect(mockSaveData).not.toHaveBeenCalled();

      // 1초 경과
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // 저장 실행
      await waitFor(() => {
        expect(mockSaveData).toHaveBeenCalledTimes(1);
      });
    });

    it('연속 입력 시 마지막 타이머만 실행 (debounce)', async () => {
      const mockSaveData = vi.fn().mockResolvedValue(undefined);
      const mockLoadData = vi.fn().mockResolvedValue([
        { id: 'test-id', category: '', goal: '', confirmed: false }
      ]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData,
          debounceMs: 1000
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // 0.5초 간격으로 3번 수정
      act(() => {
        result.current.updateItem('test-id', { goal: '목표 1' });
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      act(() => {
        result.current.updateItem('test-id', { goal: '목표 2' });
      });

      act(() => {
        vi.advanceTimersByTime(500);
      });

      act(() => {
        result.current.updateItem('test-id', { goal: '목표 3' });
      });

      // 마지막 입력 후 1초 경과
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      // 저장은 1번만 실행 (마지막 값)
      await waitFor(() => {
        expect(mockSaveData).toHaveBeenCalledTimes(1);
      });

      const savedData = mockSaveData.mock.calls[0][1];
      expect(savedData[0].goal).toBe('목표 3');
    });
  });

  describe('4. UUID 일관성 검증', () => {
    it('클라이언트 생성 UUID가 저장 후에도 유지됨', async () => {
      const clientId = uuidv4();
      const mockSaveData = vi.fn().mockResolvedValue(undefined);
      const mockLoadData = vi.fn().mockResolvedValue([]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // UUID가 지정된 항목 추가
      act(() => {
        result.current.addItem();
      });

      // 생성된 항목의 ID 확인
      const createdId = result.current.data[0]?.id;
      expect(uuidValidate(createdId)).toBe(true);

      // 1초 후 저장
      act(() => {
        vi.advanceTimersByTime(1000);
      });

      await waitFor(() => {
        expect(mockSaveData).toHaveBeenCalled();
      });

      // 저장된 데이터의 ID가 동일한지 확인
      const savedData = mockSaveData.mock.calls[0][1];
      expect(savedData[0].id).toBe(createdId);
    });

    it('여러 항목 추가 시 모든 UUID가 고유함', async () => {
      const mockSaveData = vi.fn().mockResolvedValue(undefined);
      const mockLoadData = vi.fn().mockResolvedValue([]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // 10개 항목 추가
      act(() => {
        for (let i = 0; i < 10; i++) {
          result.current.addItem();
        }
      });

      const ids = result.current.data.map(item => item.id);
      const uniqueIds = new Set(ids);

      expect(ids.length).toBe(10);
      expect(uniqueIds.size).toBe(10);
      ids.forEach(id => {
        expect(uuidValidate(id)).toBe(true);
      });
    });
  });

  describe('5. Upsert 패턴 시뮬레이션', () => {
    it('새 항목 추가 - CREATE 동작', async () => {
      const mockSaveData = vi.fn().mockImplementation(async (sessionId, data) => {
        // Upsert 패턴 시뮬레이션
        // 클라이언트 UUID 보존 확인
        data.forEach((item: any) => {
          expect(uuidValidate(item.id)).toBe(true);
        });
      });
      const mockLoadData = vi.fn().mockResolvedValue([]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.addItem();
      });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      await waitFor(() => {
        expect(mockSaveData).toHaveBeenCalled();
      });
    });

    it('기존 항목 수정 - UPDATE 동작', async () => {
      const existingId = uuidv4();
      const mockSaveData = vi.fn().mockResolvedValue(undefined);
      const mockLoadData = vi.fn().mockResolvedValue([
        { id: existingId, category: '카테고리 A', goal: '목표 A', confirmed: false }
      ]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // 기존 항목 수정
      act(() => {
        result.current.updateItem(existingId, { goal: '수정된 목표' });
      });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      await waitFor(() => {
        expect(mockSaveData).toHaveBeenCalled();
      });

      const savedData = mockSaveData.mock.calls[0][1];
      expect(savedData[0].id).toBe(existingId); // UUID 동일
      expect(savedData[0].goal).toBe('수정된 목표'); // 내용 변경
    });

    it('항목 삭제 - DELETE 동작', async () => {
      const id1 = uuidv4();
      const id2 = uuidv4();
      const mockSaveData = vi.fn().mockResolvedValue(undefined);
      const mockLoadData = vi.fn().mockResolvedValue([
        { id: id1, category: '카테고리 1', goal: '목표 1', confirmed: false },
        { id: id2, category: '카테고리 2', goal: '목표 2', confirmed: false }
      ]);

      const { result } = renderHook(() =>
        useAutoSave({
          sessionId: 'test-session',
          defaultItem: createDefaultProjectGoal,
          validate: validateProjectGoals,
          loadData: mockLoadData,
          saveData: mockSaveData
        })
      );

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // 항목 삭제
      act(() => {
        result.current.deleteItem(id1);
      });

      act(() => {
        vi.advanceTimersByTime(1000);
      });

      await waitFor(() => {
        expect(mockSaveData).toHaveBeenCalled();
      });

      const savedData = mockSaveData.mock.calls[0][1];
      expect(savedData.length).toBe(1);
      expect(savedData[0].id).toBe(id2); // id1은 삭제됨
    });
  });

  describe('6. 검증 메시지 형식 규칙', () => {
    it('단일 항목 - "필드명이 비어있습니다"', () => {
      const result = validateProjectBasicInfo({
        id: uuidv4(),
        projectName: '',
        strategy: ''
      });

      result.missingItems.forEach(msg => {
        expect(msg).toMatch(/이 비어있습니다$/);
        expect(msg).not.toMatch(/번째 항목:/);
      });
    });

    it('배열 항목 - "N번째 항목: 필드명이 비어있습니다"', () => {
      const result = validateProjectGoals([
        { id: uuidv4(), category: '', goal: '', confirmed: false },
        { id: uuidv4(), category: '', goal: '', confirmed: false }
      ]);

      result.missingItems.forEach(msg => {
        expect(msg).toMatch(/^\d+번째 (목표|계획): .+이 비어있습니다$/);
      });
    });

    it('날짜 검증 - "N번째 항목: 구체적인 오류 설명"', () => {
      const result = validateOtherPlans([
        {
          id: uuidv4(),
          planContent: '계획',
          expectedPeriodStartDate: '2024-12-31',
          expectedPeriodEndDate: '2024-01-01',
          confirmed: false
        }
      ]);

      const dateError = result.missingItems.find(msg => msg.includes('시작일이 종료일보다'));
      expect(dateError).toBeDefined();
      expect(dateError).toMatch(/^\d+번째 계획: 시작일이 종료일보다 늦습니다$/);
    });
  });
});
