'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import ValidationModal from '@/components/ui/validation-modal';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, XCircle, AlertCircle, Trash2 } from 'lucide-react';

/**
 * 디자인 시스템 테스트 페이지
 *
 * 프로젝트 전체에서 사용할 색상 규칙을 시각화하고 테스트합니다.
 *
 * 색상 규칙:
 * - Primary (민트 그린): 긍정적/기본 액션
 * - Secondary (레드): 중요/경고성 액션
 * - 확인/완료/저장 버튼: bg-secondary-600
 * - 삭제 버튼: variant="destructive" or bg-secondary-700
 * - 닫기/취소 버튼: variant="outline" or variant="ghost"
 */
export default function DesignSystemTest() {
  const [validationModalOpen, setValidationModalOpen] = useState(false);
  const [testDialogOpen, setTestDialogOpen] = useState(false);

  // 색상 팔레트 데이터
  const primaryColors = [
    { name: 'primary-50', value: '#f0fdf7', var: '--color-primary-50' },
    { name: 'primary-100', value: '#dcfce9', var: '--color-primary-100' },
    { name: 'primary-200', value: '#bbf7d4', var: '--color-primary-200' },
    { name: 'primary-300', value: '#86efb0', var: '--color-primary-300' },
    { name: 'primary-400', value: '#4ade84', var: '--color-primary-400' },
    { name: 'primary-500', value: '#22c55e', var: '--color-primary-500' },
    { name: 'primary-600', value: '#16a34a', var: '--color-primary-600' },
    { name: 'primary-700', value: '#15803d', var: '--color-primary-700' },
    { name: 'primary-800', value: '#166534', var: '--color-primary-800' },
    { name: 'primary-900', value: '#14532d', var: '--color-primary-900' },
    { name: 'primary-950', value: '#052e16', var: '--color-primary-950' },
  ];

  const secondaryColors = [
    { name: 'secondary-50', value: '#fef2f2', var: '--color-secondary-50' },
    { name: 'secondary-100', value: '#fee2e2', var: '--color-secondary-100' },
    { name: 'secondary-200', value: '#fecaca', var: '--color-secondary-200' },
    { name: 'secondary-300', value: '#fca5a5', var: '--color-secondary-300' },
    { name: 'secondary-400', value: '#f87171', var: '--color-secondary-400' },
    { name: 'secondary-500', value: '#ef4444', var: '--color-secondary-500' },
    { name: 'secondary-600', value: '#ae2620', var: '--color-secondary-600' },
    { name: 'secondary-700', value: '#991f1a', var: '--color-secondary-700' },
    { name: 'secondary-800', value: '#7f1d1a', var: '--color-secondary-800' },
    { name: 'secondary-900', value: '#6b1d1b', var: '--color-secondary-900' },
    { name: 'secondary-950', value: '#3a0a09', var: '--color-secondary-950' },
  ];

  return (
    <div className="container mx-auto p-6 space-y-8 max-w-7xl">
      {/* 헤더 */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">디자인 시스템 색상 규칙</h1>
        <p className="text-gray-600">
          프로젝트 전체에서 일관되게 사용할 버튼, 모달, 색상 규칙을 시각화합니다.
        </p>
      </div>

      {/* 색상 규칙 요약 */}
      <Card>
        <CardHeader>
          <CardTitle>색상 사용 규칙</CardTitle>
          <CardDescription>각 상황에 맞는 색상과 variant 선택 가이드</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-secondary-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-900">확인 / 완료 / 저장 버튼</p>
                <p className="text-sm text-gray-600">bg-secondary-600 (레드) - 명확한 액션 강조</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Trash2 className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-900">삭제 버튼</p>
                <p className="text-sm text-gray-600">variant=&quot;destructive&quot; 또는 bg-secondary-700 (더 진한 레드)</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <XCircle className="h-5 w-5 text-gray-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-900">닫기 / 취소 버튼</p>
                <p className="text-sm text-gray-600">variant=&quot;outline&quot; 또는 variant=&quot;ghost&quot;</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-primary-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold text-gray-900">모달 배경</p>
                <p className="text-sm text-gray-600">bg-[#f0fdf7] (primary-50) - 부드러운 민트 배경</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 버튼 Variants */}
      <Card>
        <CardHeader>
          <CardTitle>버튼 Variants</CardTitle>
          <CardDescription>shadcn UI 버튼의 모든 variants</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Default */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Default (Primary)</p>
              <Button variant="default" className="w-full">
                기본 액션 버튼
              </Button>
              <p className="text-xs text-gray-500">bg-primary (민트 그린)</p>
            </div>

            {/* Secondary */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Secondary</p>
              <Button variant="secondary" className="w-full">
                중요 액션 버튼
              </Button>
              <p className="text-xs text-gray-500">bg-secondary (레드)</p>
            </div>

            {/* Destructive */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Destructive</p>
              <Button variant="destructive" className="w-full">
                삭제 버튼
              </Button>
              <p className="text-xs text-gray-500">bg-destructive (강한 레드)</p>
            </div>

            {/* Outline */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Outline</p>
              <Button variant="outline" className="w-full">
                취소 / 닫기 버튼
              </Button>
              <p className="text-xs text-gray-500">border + bg-background</p>
            </div>

            {/* Ghost */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Ghost</p>
              <Button variant="ghost" className="w-full">
                보조 액션 버튼
              </Button>
              <p className="text-xs text-gray-500">투명 배경 + hover 효과</p>
            </div>

            {/* Link */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Link</p>
              <Button variant="link" className="w-full">
                링크형 버튼
              </Button>
              <p className="text-xs text-gray-500">텍스트 + 밑줄</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 실제 사용 예시 */}
      <Card>
        <CardHeader>
          <CardTitle>실제 사용 예시</CardTitle>
          <CardDescription>권장 버튼 조합 패턴</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* 확인/취소 패턴 */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">1. 확인 / 취소 다이얼로그</p>
              <div className="flex gap-2 p-4 bg-gray-50 rounded-lg">
                <Button variant="outline" className="flex-1">
                  취소
                </Button>
                <Button className="flex-1 bg-secondary-600 hover:bg-secondary-700">
                  확인
                </Button>
              </div>
            </div>

            {/* 저장/닫기 패턴 */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">2. 저장 / 닫기 다이얼로그</p>
              <div className="flex gap-2 p-4 bg-gray-50 rounded-lg">
                <Button variant="ghost">
                  닫기
                </Button>
                <Button className="bg-secondary-600 hover:bg-secondary-700">
                  저장
                </Button>
              </div>
            </div>

            {/* 삭제/취소 패턴 */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">3. 삭제 / 취소 다이얼로그</p>
              <div className="flex gap-2 p-4 bg-gray-50 rounded-lg">
                <Button variant="outline" className="flex-1">
                  취소
                </Button>
                <Button variant="destructive" className="flex-1">
                  삭제
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 모달 테스트 */}
      <Card>
        <CardHeader>
          <CardTitle>모달 테스트</CardTitle>
          <CardDescription>실제 모달의 배경색과 버튼 스타일 확인</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* ValidationModal */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">ValidationModal (검증 에러)</p>
              <Button
                onClick={() => setValidationModalOpen(true)}
                className="w-full"
              >
                ValidationModal 열기
              </Button>
              <div className="text-xs text-gray-500 space-y-1">
                <p>• 배경: primary-50 (#f0fdf7)</p>
                <p>• 확인 버튼: secondary-600</p>
              </div>
            </div>

            {/* AlertDialog */}
            <div className="space-y-3">
              <p className="text-sm font-semibold text-gray-700">AlertDialog (일반 확인)</p>
              <AlertDialog open={testDialogOpen} onOpenChange={setTestDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button className="w-full">AlertDialog 열기</Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-secondary-600">테스트 다이얼로그</AlertDialogTitle>
                    <AlertDialogDescription>
                      이 다이얼로그는 primary-50 배경색을 사용합니다.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>취소</AlertDialogCancel>
                    <AlertDialogAction className="bg-secondary-600 hover:bg-secondary-700">
                      확인
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <div className="text-xs text-gray-500 space-y-1">
                <p>• 배경: primary-50 (#f0fdf7)</p>
                <p>• 확인: secondary-600</p>
                <p>• 취소: outline</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 색상 팔레트 */}
      <Card>
        <CardHeader>
          <CardTitle>Primary 색상 팔레트 (민트 그린)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {primaryColors.map((color) => (
              <div key={color.name} className="space-y-2">
                <div
                  className="h-20 rounded-lg border shadow-sm"
                  style={{ backgroundColor: color.value }}
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-gray-900">{color.name}</p>
                  <p className="text-xs text-gray-500">{color.value}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Secondary 색상 팔레트 (레드)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {secondaryColors.map((color) => (
              <div key={color.name} className="space-y-2">
                <div
                  className="h-20 rounded-lg border shadow-sm"
                  style={{ backgroundColor: color.value }}
                />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-gray-900">{color.name}</p>
                  <p className="text-xs text-gray-500">{color.value}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ValidationModal 컴포넌트 */}
      <ValidationModal
        isOpen={validationModalOpen}
        onClose={() => setValidationModalOpen(false)}
        title="학습 현황 저장 불가"
        items={[
          '1번째 항목: 과목명이 비어있습니다',
          '1번째 항목: 교재명이 비어있습니다',
          '2번째 항목: 목적이 비어있습니다',
          '2번째 항목: 주간 평균시간이 비어있습니다',
        ]}
      />
    </div>
  );
}
