'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Check, Info, AlertCircle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface Subject {
  id: string;
  name: string;
  date: string | null;
  addedToMonthly: boolean;
}

export default function TestMonthlyFeedbackPage() {
  // 방법 1: 자동 추가 + Toast
  const [subjects1, setSubjects1] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);

  // 방법 2: 자동 추가 + 배지 표시
  const [subjects2, setSubjects2] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);

  // 방법 3: 자동 추가 + 알림 다이얼로그
  const [subjects3, setSubjects3] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);
  const [showDialog, setShowDialog] = useState(false);
  const [dialogMessage, setDialogMessage] = useState('');

  // 방법 4: 적용 버튼 (비추천)
  const [subjects4, setSubjects4] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);

  // 방법 5: 자동 추가 + 배너 알림
  const [subjects5, setSubjects5] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);
  const [bannerMessage, setBannerMessage] = useState('');

  // 방법 6: 자동 추가 + 명확한 대형 배지
  const [subjects6, setSubjects6] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);

  // 방법 8: 첫 사용 온보딩 + 자동 추가
  const [subjects8, setSubjects8] = useState<Subject[]>([
    { id: '1', name: '국어', date: null, addedToMonthly: false },
    { id: '2', name: '수학', date: null, addedToMonthly: false },
    { id: '3', name: '영어', date: null, addedToMonthly: false },
  ]);
  const [showOnboarding8, setShowOnboarding8] = useState(true);
  const [showOnboardingModal8, setShowOnboardingModal8] = useState(false);

  // 초기화 함수들
  const reset1 = () => {
    setSubjects1([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
  };

  const reset2 = () => {
    setSubjects2([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
  };

  const reset3 = () => {
    setSubjects3([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
  };

  const reset4 = () => {
    setSubjects4([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
  };

  const reset5 = () => {
    setSubjects5([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
    setBannerMessage('');
  };

  const reset6 = () => {
    setSubjects6([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
  };

  const reset8 = () => {
    setSubjects8([
      { id: '1', name: '국어', date: null, addedToMonthly: false },
      { id: '2', name: '수학', date: null, addedToMonthly: false },
      { id: '3', name: '영어', date: null, addedToMonthly: false },
    ]);
    setShowOnboarding8(true);
    setShowOnboardingModal8(false);
  };

  // 방법 1 핸들러
  const handleDateSelect1 = (id: string, subjectName: string) => {
    setSubjects1((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, date: '2025-10-23', addedToMonthly: true } : s
      )
    );
    toast.info(`월간 계획에 ${subjectName} 과목이 추가되었습니다`, {
      duration: 3000,
    });
  };

  // 방법 2 핸들러
  const handleDateSelect2 = (id: string) => {
    setSubjects2((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, date: '2025-10-23', addedToMonthly: true } : s
      )
    );
  };

  // 방법 3 핸들러
  const handleDateSelect3 = (id: string, subjectName: string) => {
    setSubjects3((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, date: '2025-10-23', addedToMonthly: true } : s
      )
    );
    setDialogMessage(`${subjectName} 과목이 10월 23일 월간 계획에 추가되었습니다.`);
    setShowDialog(true);
  };

  // 방법 4 핸들러
  const handleDateSelect4 = (id: string) => {
    setSubjects4((prev) =>
      prev.map((s) => (s.id === id ? { ...s, date: '2025-10-23' } : s))
    );
  };

  const handleApply4 = (id: string, subjectName: string) => {
    setSubjects4((prev) =>
      prev.map((s) => (s.id === id ? { ...s, addedToMonthly: true } : s))
    );
    toast.success(`${subjectName} 과목이 월간 계획에 추가되었습니다`);
  };

  // 방법 5 핸들러
  const handleDateSelect5 = (id: string, subjectName: string) => {
    setSubjects5((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, date: '2025-10-23', addedToMonthly: true } : s
      )
    );
    setBannerMessage(`✅ ${subjectName} 과목이 월간 계획에 추가되었습니다`);
  };

  // 방법 6 핸들러
  const handleDateSelect6 = (id: string) => {
    setSubjects6((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, date: '2025-10-23', addedToMonthly: true } : s
      )
    );
  };

  // 방법 8 핸들러
  const handleStartOnboarding8 = () => {
    setShowOnboardingModal8(true);
  };

  const handleOnboardingConfirm8 = () => {
    setShowOnboardingModal8(false);
    setShowOnboarding8(false);
  };

  const handleDateSelect8 = (id: string) => {
    setSubjects8((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, date: '2025-10-23', addedToMonthly: true } : s
      )
    );
  };

  return (
    <div className="container mx-auto p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-4">월간 계획 추가 피드백 비교</h1>
        <p className="text-gray-600 mb-2">
          학습 로드맵에서 날짜를 선택했을 때, 월간 계획에 추가되는 것을 어떻게 알려줄까요?
        </p>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <Info className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-800">테스트 방법</p>
              <p className="text-sm text-yellow-700">
                각 방법에서 "날짜 선택" 버튼을 클릭해보고, 어떤 피드백이 가장 좋은지 비교해보세요.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* 방법 1: 자동 추가 + Toast */}
        <Card className="border-2">
          <CardHeader className="bg-blue-50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                방법 1: 자동 추가 + Toast 알림 (현재)
              </CardTitle>
              <Button onClick={reset1} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              날짜 선택 시 자동으로 월간에 추가되고, Toast로 알림
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-green-600">✅ 장점: 간단함, 방해 안 됨</p>
              <p className="text-xs text-red-600">❌ 단점: Toast가 사라짐, 놓칠 수 있음</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>과목</TableHead>
                  <TableHead>학습 날짜</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects1.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell className="font-medium">{subject.name}</TableCell>
                    <TableCell>
                      {subject.date ? (
                        <span className="text-sm text-gray-600">{subject.date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">미선택</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {!subject.date ? (
                        <Button
                          size="sm"
                          onClick={() => handleDateSelect1(subject.id, subject.name)}
                        >
                          날짜 선택
                        </Button>
                      ) : (
                        <Badge className="bg-green-600">추가됨</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 방법 2: 자동 추가 + 테이블 배지 */}
        <Card className="border-2 border-green-500">
          <CardHeader className="bg-green-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  방법 2: 자동 추가 + 테이블 배지 표시 (추천 ⭐⭐⭐)
                </CardTitle>
                <Badge className="bg-green-600 text-white">추천</Badge>
              </div>
              <Button onClick={reset2} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              날짜 선택 시 자동으로 월간에 추가되고, 테이블에 배지로 표시
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-green-600">✅ 장점: 항상 보임, 직관적, 방해 안 됨</p>
              <p className="text-xs text-green-600">✅ 한눈에 어떤 과목이 월간에 있는지 파악</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>과목</TableHead>
                  <TableHead>학습 날짜</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects2.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell className="font-medium">{subject.name}</TableCell>
                    <TableCell>
                      {subject.date ? (
                        <span className="text-sm text-gray-600">{subject.date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">미선택</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {subject.addedToMonthly && (
                        <Badge className="bg-blue-600 text-white">
                          <Calendar className="h-3 w-3 mr-1" />
                          월간
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {!subject.date ? (
                        <Button size="sm" onClick={() => handleDateSelect2(subject.id)}>
                          날짜 선택
                        </Button>
                      ) : (
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          <Check className="h-3 w-3 mr-1" />
                          완료
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 방법 3: 자동 추가 + 확인 다이얼로그 */}
        <Card className="border-2">
          <CardHeader className="bg-purple-50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                방법 3: 자동 추가 + 확인 다이얼로그
              </CardTitle>
              <Button onClick={reset3} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              날짜 선택 시 자동으로 월간에 추가되고, 확인 다이얼로그 표시
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-green-600">✅ 장점: 명확함, 놓칠 수 없음</p>
              <p className="text-xs text-red-600">❌ 단점: 클릭 한 번 더 필요 (귀찮음)</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>과목</TableHead>
                  <TableHead>학습 날짜</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects3.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell className="font-medium">{subject.name}</TableCell>
                    <TableCell>
                      {subject.date ? (
                        <span className="text-sm text-gray-600">{subject.date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">미선택</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {!subject.date ? (
                        <Button
                          size="sm"
                          onClick={() => handleDateSelect3(subject.id, subject.name)}
                        >
                          날짜 선택
                        </Button>
                      ) : (
                        <Badge className="bg-green-600">추가됨</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 방법 4: 적용 버튼 (비추천) */}
        <Card className="border-2 border-red-500">
          <CardHeader className="bg-red-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  방법 4: 적용 버튼 방식 (비추천 ❌)
                </CardTitle>
                <Badge variant="destructive">비추천</Badge>
              </div>
              <Button onClick={reset4} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              날짜 선택 후 "적용" 버튼을 눌러야 월간 계획에 추가됨
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-red-600">❌ 단점: 2단계 필요 (날짜 선택 + 적용)</p>
              <p className="text-xs text-red-600">❌ 적용 안 눌러서 월간에 안 들어가는 실수</p>
              <p className="text-xs text-red-600">❌ "날짜 선택이랑 적용이 왜 따로?" 혼란</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>과목</TableHead>
                  <TableHead>학습 날짜</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects4.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell className="font-medium">{subject.name}</TableCell>
                    <TableCell>
                      {subject.date ? (
                        <span className="text-sm text-gray-600">{subject.date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">미선택</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {subject.addedToMonthly ? (
                        <Badge className="bg-green-600">월간 추가됨</Badge>
                      ) : subject.date ? (
                        <Badge variant="outline" className="text-orange-600 border-orange-600">
                          <AlertCircle className="h-3 w-3 mr-1" />
                          적용 필요
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {!subject.date ? (
                          <Button size="sm" onClick={() => handleDateSelect4(subject.id)}>
                            날짜 선택
                          </Button>
                        ) : !subject.addedToMonthly ? (
                          <Button
                            size="sm"
                            className="bg-secondary-600 hover:bg-secondary-700"
                            onClick={() => handleApply4(subject.id, subject.name)}
                          >
                            월간에 적용
                          </Button>
                        ) : (
                          <Badge className="bg-green-600">완료</Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 방법 5: 자동 추가 + 배너 알림 */}
        <Card className="border-2">
          <CardHeader className="bg-indigo-50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                방법 5: 자동 추가 + 상단 배너 알림
              </CardTitle>
              <Button onClick={reset5} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              날짜 선택 시 자동으로 월간에 추가되고, 상단 배너로 알림
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-green-600">✅ 장점: 눈에 잘 띔, 직접 닫기 전까지 유지</p>
              <p className="text-xs text-red-600">❌ 단점: 공간 차지, 약간 방해될 수 있음</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {bannerMessage && (
              <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-800">{bannerMessage}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setBannerMessage('')}
                  className="h-6 w-6 p-0"
                >
                  ×
                </Button>
              </div>
            )}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>과목</TableHead>
                  <TableHead>학습 날짜</TableHead>
                  <TableHead>액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects5.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell className="font-medium">{subject.name}</TableCell>
                    <TableCell>
                      {subject.date ? (
                        <span className="text-sm text-gray-600">{subject.date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">미선택</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {!subject.date ? (
                        <Button
                          size="sm"
                          onClick={() => handleDateSelect5(subject.id, subject.name)}
                        >
                          날짜 선택
                        </Button>
                      ) : (
                        <Badge className="bg-green-600">추가됨</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* 방법 6: 자동 추가 + 명확한 대형 배지 */}
        <Card className="border-2 border-green-500">
          <CardHeader className="bg-green-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  방법 6: 자동 추가 + 명확한 대형 배지 (개선 ⭐⭐⭐)
                </CardTitle>
                <Badge className="bg-green-600 text-white">개선</Badge>
              </div>
              <Button onClick={reset6} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              날짜 선택 시 자동으로 월간에 추가되고, 눈에 잘 띄는 대형 배지로 상태 표시
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-green-600">✅ 장점: 더 명확함, 3가지 상태 구분, 애니메이션</p>
              <p className="text-xs text-green-600">✅ 배지가 크고 색상이 뚜렷해서 놓칠 수 없음</p>
              <p className="text-xs text-green-600">✅ 방법 2의 개선 버전</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[30%]">과목</TableHead>
                  <TableHead className="w-[30%]">학습 날짜</TableHead>
                  <TableHead className="w-[40%]">상태 & 액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects6.map((subject) => (
                  <TableRow key={subject.id}>
                    <TableCell className="font-medium text-base">{subject.name}</TableCell>
                    <TableCell>
                      {subject.date ? (
                        <span className="text-sm text-gray-600">{subject.date}</span>
                      ) : (
                        <span className="text-sm text-gray-400">미선택</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {!subject.date ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleDateSelect6(subject.id)}
                            >
                              날짜 선택
                            </Button>
                            <Badge
                              variant="outline"
                              className="text-gray-500 border-gray-300 px-3 py-1"
                            >
                              대기 중
                            </Badge>
                          </>
                        ) : subject.addedToMonthly ? (
                          <div className="flex items-center gap-2">
                            <Badge className="bg-green-600 text-white px-4 py-2 text-sm font-semibold shadow-sm animate-in fade-in duration-300">
                              <Calendar className="h-4 w-4 mr-2" />
                              월간 계획 추가됨
                            </Badge>
                            <Check className="h-5 w-5 text-green-600" />
                          </div>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-blue-800">개선 포인트</p>
                  <ul className="text-xs text-blue-700 space-y-1">
                    <li>• 배지 크기 증가 (px-4 py-2) - 더 눈에 잘 띔</li>
                    <li>• 아이콘 포함 (Calendar + Check) - 시각적 강화</li>
                    <li>• 3가지 상태 표시 (대기 중 → 날짜 선택 → 월간 추가)</li>
                    <li>• 애니메이션 효과 (fade-in) - 추가된 순간 명확</li>
                    <li>• 그림자 효과 (shadow-sm) - 입체감</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 방법 8: 첫 사용 온보딩 + 자동 추가 */}
        <Card className="border-2 border-purple-500">
          <CardHeader className="bg-purple-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg">
                  방법 8: 첫 사용 온보딩 + 자동 추가 (게임화 🎮)
                </CardTitle>
                <Badge className="bg-purple-600 text-white">게임화</Badge>
              </div>
              <Button onClick={reset8} variant="outline" size="sm">
                초기화
              </Button>
            </div>
            <p className="text-sm text-gray-600 mt-2">
              처음 사용 시에만 오버레이 + "시작하기" 버튼, 이후엔 자동 추가 + 대형 배지
            </p>
            <div className="mt-2 space-y-1">
              <p className="text-xs text-green-600">✅ 장점: 첫 사용자 교육, 게임 같은 재미, 효율성 유지</p>
              <p className="text-xs text-green-600">✅ 한 번만 나와서 피로도 없음</p>
              <p className="text-xs text-green-600">✅ 업계 표준 온보딩 패턴 (Notion, Figma 등)</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="relative">
              {/* 온보딩 오버레이 */}
              {showOnboarding8 && (
                <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm z-10 rounded-lg flex items-center justify-center">
                  <div className="text-center space-y-4">
                    <div className="bg-white rounded-full w-16 h-16 flex items-center justify-center mx-auto shadow-lg">
                      <Sparkles className="h-8 w-8 text-purple-600" />
                    </div>
                    <Button
                      size="lg"
                      onClick={handleStartOnboarding8}
                      className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-6 text-lg font-semibold shadow-xl"
                    >
                      🚀 학습 로드맵 시작하기
                    </Button>
                    <p className="text-white text-sm">클릭해서 시작하세요!</p>
                  </div>
                </div>
              )}

              {/* 테이블 */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[30%]">과목</TableHead>
                    <TableHead className="w-[30%]">학습 날짜</TableHead>
                    <TableHead className="w-[40%]">상태 & 액션</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjects8.map((subject) => (
                    <TableRow key={subject.id}>
                      <TableCell className="font-medium text-base">{subject.name}</TableCell>
                      <TableCell>
                        {subject.date ? (
                          <span className="text-sm text-gray-600">{subject.date}</span>
                        ) : (
                          <span className="text-sm text-gray-400">미선택</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {!subject.date ? (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleDateSelect8(subject.id)}
                                disabled={showOnboarding8}
                              >
                                날짜 선택
                              </Button>
                              <Badge
                                variant="outline"
                                className="text-gray-500 border-gray-300 px-3 py-1"
                              >
                                대기 중
                              </Badge>
                            </>
                          ) : subject.addedToMonthly ? (
                            <div className="flex items-center gap-2">
                              <Badge className="bg-green-600 text-white px-4 py-2 text-sm font-semibold shadow-sm animate-in fade-in duration-300">
                                <Calendar className="h-4 w-4 mr-2" />
                                월간 계획 추가됨
                              </Badge>
                              <Check className="h-5 w-5 text-green-600" />
                            </div>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="mt-6 bg-purple-50 border border-purple-200 rounded-lg p-4">
              <div className="flex items-start gap-2">
                <Sparkles className="h-5 w-5 text-purple-600 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-purple-800">온보딩 특징</p>
                  <ul className="text-xs text-purple-700 space-y-1">
                    <li>• 처음 사용 시에만 뿌연 오버레이 표시</li>
                    <li>• "시작하기" 버튼으로 가이드 모달 열기</li>
                    <li>• 모달에서 사용법 설명 (날짜 선택 = 자동 월간 추가)</li>
                    <li>• 확인 후 오버레이 사라지고 일반 UI로 전환</li>
                    <li>• 이후엔 방법 6과 동일 (자동 추가 + 대형 배지)</li>
                    <li>• localStorage로 "본 적 있음" 저장 가능</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 온보딩 가이드 모달 */}
      <AlertDialog open={showOnboardingModal8} onOpenChange={setShowOnboardingModal8}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogTitle className="text-xl flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-purple-600" />
            📚 학습 로드맵 사용 가이드
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-4 pt-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900 font-medium mb-2">
                ⚡ 자동 연동 기능
              </p>
              <p className="text-sm text-blue-800">
                학습 날짜를 선택하면 <strong>월간 계획에 자동으로 추가</strong>됩니다!
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-gray-700 flex items-center gap-2">
                <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">STEP 1</span>
                과목별 학습 정보 입력
              </p>
              <p className="text-sm text-gray-700 flex items-center gap-2">
                <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">STEP 2</span>
                학습 날짜 선택
              </p>
              <p className="text-sm text-gray-700 flex items-center gap-2">
                <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">STEP 3</span>
                자동으로 월간 계획 생성! ✨
              </p>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-xs text-green-800">
                💡 팁: 한 번에 학습 로드맵과 월간 계획을 모두 관리하세요!
              </p>
            </div>
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={handleOnboardingConfirm8}
              className="bg-purple-600 hover:bg-purple-700"
            >
              시작하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 확인 다이얼로그 */}
      <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogTitle>월간 계획 추가</AlertDialogTitle>
          <AlertDialogDescription>{dialogMessage}</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogAction>확인</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 최종 추천 */}
      <Card className="mt-8 border-2 border-green-600">
        <CardHeader className="bg-green-50">
          <CardTitle className="text-xl flex items-center gap-2">
            <Check className="h-6 w-6 text-green-600" />
            최종 추천: 방법 6 (자동 추가 + 명확한 대형 배지) ⭐
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">왜 방법 6이 가장 좋은가?</h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                <li>✅ <strong>항상 보임</strong> - Toast처럼 사라지지 않음</li>
                <li>✅ <strong>방해 안 됨</strong> - 다이얼로그처럼 클릭 필요 없음</li>
                <li>✅ <strong>명확함</strong> - 대형 배지 + 아이콘 + 애니메이션으로 놓칠 수 없음</li>
                <li>✅ <strong>3가지 상태 구분</strong> - 대기 중 → 날짜 선택됨 → 월간 추가됨</li>
                <li>✅ <strong>추가 클릭 없음</strong> - 적용 버튼 같은 불필요한 단계 없음</li>
                <li>✅ <strong>직관적</strong> - 배지만 봐도 바로 이해됨</li>
                <li>✅ <strong>시각적 강화</strong> - 방법 2보다 더 눈에 잘 띔</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-2">방법 2 vs 방법 6</h3>
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-700 mb-2">
                  <strong>방법 2:</strong> 작은 배지 "월간" - 심플하지만 약간 눈에 안 띔
                </p>
                <p className="text-sm text-gray-700">
                  <strong>방법 6:</strong> 대형 배지 "월간 계획 추가됨" + 아이콘 + 체크 - 확실히 보임 ✅
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">왜 적용 버튼(방법 4)은 안 좋은가?</h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                <li>❌ <strong>불필요한 단계</strong> - 날짜 선택 후 또 적용 버튼 클릭 필요</li>
                <li>❌ <strong>혼란 발생</strong> - "날짜 선택과 적용이 왜 분리되어 있지?"</li>
                <li>❌ <strong>실수 가능성</strong> - 적용 안 눌러서 월간에 안 들어가는 경우</li>
                <li>❌ <strong>논리적 일관성 부족</strong> - 날짜 선택 = 실행 의도인데 왜 또 적용?</li>
              </ul>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm text-green-800">
                <strong>결론:</strong> 자동 추가는 유지하고, 크고 명확한 배지로 상태를 표시하는 것이 가장 효율적이고 직관적입니다.
                방법 6은 "신중한 동작"에 대한 충분한 시각적 피드백을 제공합니다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
