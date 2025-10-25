'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAutoSave } from '@/hooks/useAutoSave';
import { v4 as uuidv4 } from 'uuid';
import { AutoSaveIndicator } from '@/components/ui/auto-save-indicator';

/**
 * 테스트용 데이터 타입
 */
interface TestItem {
  id: string;
  name: string;
  description: string;
}

interface TestPlan {
  id: string;
  title: string;
  items: TestItem[];
}

/**
 * useAutoSave 테스트 페이지
 *
 * 목적: 학습 로드맵과 주간 학습의 저장 방식 비교
 * 1. 방식 A: 개별 아이템 직접 업데이트 (학습 로드맵 방식)
 * 2. 방식 B: 중첩 배열 전체 교체 (주간 학습 방식)
 */
export default function TestAutoSavePage() {
  // ===== 방식 A: 개별 아이템 직접 업데이트 (학습 로드맵 방식) =====
  const itemsHandlerA = useAutoSave<TestItem>({
    sessionId: 'test-session-a',
    defaultItem: () => ({
      id: uuidv4(),
      name: '',
      description: ''
    }),
    loadData: async () => {
      // 로컬스토리지에서 로드
      const stored = localStorage.getItem('test-items-a');
      return stored ? JSON.parse(stored) : [];
    },
    saveData: async (sessionId, data) => {
      // 로컬스토리지에 저장
      console.log('[방식 A] 저장 시도:', data.length, '개 아이템');
      localStorage.setItem('test-items-a', JSON.stringify(data));
      await new Promise(resolve => setTimeout(resolve, 100)); // 서버 저장 시뮬레이션
      console.log('[방식 A] 저장 완료');
    }
  });

  // ===== 방식 B: 중첩 배열 전체 교체 (주간 학습 방식) =====
  const plansHandlerB = useAutoSave<TestPlan>({
    sessionId: 'test-session-b',
    defaultItem: () => ({
      id: uuidv4(),
      title: '',
      items: []
    }),
    loadData: async () => {
      const stored = localStorage.getItem('test-plans-b');
      return stored ? JSON.parse(stored) : [];
    },
    saveData: async (sessionId, data) => {
      console.log('[방식 B] 저장 시도:', data.length, '개 플랜');
      localStorage.setItem('test-plans-b', JSON.stringify(data));
      await new Promise(resolve => setTimeout(resolve, 100));
      console.log('[방식 B] 저장 완료');
    }
  });

  // 방식 A: 개별 아이템 업데이트
  const handleUpdateItemA = (id: string, field: keyof TestItem, value: string) => {
    console.log(`[방식 A] 입력: ${field} = ${value}`);
    itemsHandlerA.updateItem(id, { [field]: value });
  };

  // 방식 B: 중첩 배열 전체 교체 (현재 주간 학습 방식)
  const handleUpdateItemB = (planId: string, itemId: string, field: keyof TestItem, value: string) => {
    console.log(`[방식 B] 입력: ${field} = ${value}`);
    const plan = plansHandlerB.data.find(p => p.id === planId);
    if (!plan) return;

    const updatedItems = plan.items.map(item =>
      item.id === itemId ? { ...item, [field]: value } : item
    );

    plansHandlerB.updateItem(planId, {
      items: updatedItems
    });
  };

  // 초기 데이터 추가
  React.useEffect(() => {
    if (!itemsHandlerA.isLoading && itemsHandlerA.data.length === 0) {
      itemsHandlerA.addItem();
      itemsHandlerA.addItem();
    }
    if (!plansHandlerB.isLoading && plansHandlerB.data.length === 0) {
      const newPlan = plansHandlerB.addItem();
      // 플랜에 아이템 추가
      plansHandlerB.updateItem(newPlan.id, {
        items: [
          { id: uuidv4(), name: '', description: '' },
          { id: uuidv4(), name: '', description: '' }
        ]
      });
    }
  }, [itemsHandlerA.isLoading, plansHandlerB.isLoading]);

  if (itemsHandlerA.isLoading || plansHandlerB.isLoading) {
    return <div className="p-8">로딩 중...</div>;
  }

  return (
    <div className="container mx-auto p-8 space-y-8">
      <h1 className="text-2xl font-bold">useAutoSave 저장 방식 비교 테스트</h1>

      {/* 방식 A: 개별 아이템 직접 업데이트 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>방식 A: 개별 아이템 직접 업데이트 (학습 로드맵 방식)</span>
            <AutoSaveIndicator isSaving={itemsHandlerA.isSaving} />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            각 아이템을 직접 updateItem으로 업데이트합니다.
          </p>

          {itemsHandlerA.data.map((item, index) => (
            <div key={item.id} className="border p-4 rounded space-y-2">
              <h3 className="font-semibold">아이템 {index + 1}</h3>
              <div>
                <label className="text-sm text-gray-600">이름</label>
                <Input
                  value={item.name}
                  onChange={(e) => handleUpdateItemA(item.id, 'name', e.target.value)}
                  placeholder="이름을 입력하세요"
                />
              </div>
              <div>
                <label className="text-sm text-gray-600">설명</label>
                <Input
                  value={item.description}
                  onChange={(e) => handleUpdateItemA(item.id, 'description', e.target.value)}
                  placeholder="설명을 입력하세요"
                />
              </div>
            </div>
          ))}

          <Button onClick={() => itemsHandlerA.addItem()}>아이템 추가</Button>
        </CardContent>
      </Card>

      {/* 방식 B: 중첩 배열 전체 교체 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>방식 B: 중첩 배열 전체 교체 (현재 주간 학습 방식)</span>
            <AutoSaveIndicator isSaving={plansHandlerB.isSaving} />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            플랜 안의 items 배열 전체를 교체하여 업데이트합니다.
          </p>

          {plansHandlerB.data.map((plan, planIndex) => (
            <div key={plan.id} className="border-2 p-4 rounded space-y-4 bg-blue-50">
              <h3 className="font-bold">플랜 {planIndex + 1}</h3>

              {plan.items.map((item, itemIndex) => (
                <div key={item.id} className="border p-4 rounded bg-white space-y-2">
                  <h4 className="font-semibold">아이템 {itemIndex + 1}</h4>
                  <div>
                    <label className="text-sm text-gray-600">이름</label>
                    <Input
                      value={item.name}
                      onChange={(e) => handleUpdateItemB(plan.id, item.id, 'name', e.target.value)}
                      placeholder="이름을 입력하세요"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">설명</label>
                    <Input
                      value={item.description}
                      onChange={(e) => handleUpdateItemB(plan.id, item.id, 'description', e.target.value)}
                      placeholder="설명을 입력하세요"
                    />
                  </div>
                </div>
              ))}

              <Button
                onClick={() => {
                  plansHandlerB.updateItem(plan.id, {
                    items: [...plan.items, { id: uuidv4(), name: '', description: '' }]
                  });
                }}
              >
                아이템 추가
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 디버깅 정보 */}
      <Card>
        <CardHeader>
          <CardTitle>디버깅 정보</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>
            <strong>방식 A 저장 중:</strong> {itemsHandlerA.isSaving ? '예' : '아니오'}
          </div>
          <div>
            <strong>방식 B 저장 중:</strong> {plansHandlerB.isSaving ? '예' : '아니오'}
          </div>
          <div className="text-sm text-gray-600 mt-4">
            👉 콘솔을 열어서 저장 로그를 확인하세요.<br />
            - 방식 A는 타이핑 중에도 부드럽게 동작합니다.<br />
            - 방식 B는 배열 전체를 교체하므로 성능 이슈가 있을 수 있습니다.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
