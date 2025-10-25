'use client';

import { useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function TestSelectPage() {
  const [value1, setValue1] = useState<string>('');
  const [value2, setValue2] = useState<string | undefined>(undefined);
  const [value3, setValue3] = useState<string>('normal'); // 비교용: 초기값 있음

  return (
    <div className="container mx-auto p-8 space-y-6">
      <h1 className="text-3xl font-bold">Select 컴포넌트 호버 테스트</h1>

      <div className="bg-yellow-100 p-4 rounded-lg border-2 border-yellow-400">
        <p className="font-bold text-lg">✋ 호버 테스트 방법:</p>
        <p className="mt-2">1. Select를 클릭해서 드롭다운을 엽니다</p>
        <p>2. 각 옵션에 마우스를 천천히 올려보세요</p>
        <p>3. 배경색이 변하면 호버 효과가 작동하는 것입니다</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>테스트 1: value = 빈 문자열 (&apos;&apos;)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Select value={value1} onValueChange={setValue1}>
            <SelectTrigger>
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="very-satisfied">매우 만족</SelectItem>
              <SelectItem value="satisfied">만족</SelectItem>
              <SelectItem value="normal">보통</SelectItem>
              <SelectItem value="dissatisfied">불만족</SelectItem>
              <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-gray-600">현재 값: &quot;{value1}&quot;</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>테스트 2: value = undefined</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Select value={value2} onValueChange={setValue2}>
            <SelectTrigger>
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="very-satisfied">매우 만족</SelectItem>
              <SelectItem value="satisfied">만족</SelectItem>
              <SelectItem value="normal">보통</SelectItem>
              <SelectItem value="dissatisfied">불만족</SelectItem>
              <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-gray-600">현재 값: {value2 === undefined ? 'undefined' : `"${value2}"`}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>테스트 3: value = &apos;normal&apos; (비교용)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Select value={value3} onValueChange={setValue3}>
            <SelectTrigger>
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="very-satisfied">매우 만족</SelectItem>
              <SelectItem value="satisfied">만족</SelectItem>
              <SelectItem value="normal">보통</SelectItem>
              <SelectItem value="dissatisfied">불만족</SelectItem>
              <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-gray-600">현재 값: &quot;{value3}&quot;</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>테스트 4: value prop 없음</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Select onValueChange={(val) => console.log('선택됨:', val)}>
            <SelectTrigger>
              <SelectValue placeholder="선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="very-satisfied">매우 만족</SelectItem>
              <SelectItem value="satisfied">만족</SelectItem>
              <SelectItem value="normal">보통</SelectItem>
              <SelectItem value="dissatisfied">불만족</SelectItem>
              <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-gray-600">Uncontrolled 모드 (value prop 없음)</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>테스트 5: SelfObservationTable과 동일한 패턴</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(() => {
            const testInterruption = ''; // DB에서 빈 문자열로 로드된 경우
            return (
              <>
                <Select
                  value={testInterruption || undefined}
                  onValueChange={(val) => console.log('선택됨:', val)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="very-satisfied">매우 만족</SelectItem>
                    <SelectItem value="satisfied">만족</SelectItem>
                    <SelectItem value="normal">보통</SelectItem>
                    <SelectItem value="dissatisfied">불만족</SelectItem>
                    <SelectItem value="very-dissatisfied">매우 불만족</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-gray-600">
                  원본 값: &quot;{testInterruption}&quot;, Select value: {testInterruption || undefined === undefined ? 'undefined' : `"${testInterruption}"`}
                </p>
              </>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}
