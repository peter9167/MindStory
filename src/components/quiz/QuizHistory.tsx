'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, Calendar, BookOpen, Award, CheckCircle } from 'lucide-react';
import type { QuizResult } from '@/lib/quiz-storage';
import { getQuizResultsBySession, deleteQuizResult } from '@/lib/quiz-storage';
import QuizResult from './QuizResult';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface QuizHistoryProps {
  sessionId: string;
  onViewResult?: (result: QuizResult) => void;
}

export default function QuizHistory({ sessionId, onViewResult }: QuizHistoryProps) {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [selectedResult, setSelectedResult] = useState<QuizResult | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadResults();
  }, [sessionId]);

  const loadResults = () => {
    const data = getQuizResultsBySession(sessionId);
    setResults(data);
  };

  const handleDelete = (resultId: string) => {
    deleteQuizResult(resultId);
    loadResults();
    setDeleteConfirm(null);
  };

  const handleViewResult = (result: QuizResult) => {
    setSelectedResult(result);
    if (onViewResult) {
      onViewResult(result);
    }
  };

  const handleCloseDetail = () => {
    setSelectedResult(null);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${year}년 ${month}월 ${day}일`;
  };

  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    return `${month}/${day} ${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  // 상세 보기 모드
  if (selectedResult) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={handleCloseDetail} className="mb-4">
          ← 목록으로
        </Button>
        <QuizResult
          quiz={selectedResult.quiz}
          userAnswers={selectedResult.userAnswers}
          onRetry={() => {}}
          onBackToSetup={() => {}}
        />
      </div>
    );
  }

  // 목록 보기 모드
  return (
    <div className="space-y-3">
      {results.length === 0 ? (
        <div className="bg-gray-100 rounded-lg p-8 text-center shadow-sm border border-gray-300">
          <div className="text-4xl mb-3">📝</div>
          <h3 className="text-lg font-bold text-gray-800 mb-1.5">아직 풀이 기록이 없습니다</h3>
          <p className="text-sm text-gray-600">문제를 풀고 제출하면 여기에 기록됩니다.</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <Award className="h-5 w-5 text-primary-600" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-gray-900">풀이 기록</h3>
              <p className="text-xs sm:text-sm text-gray-600">
                총 <span className="font-semibold text-primary-600">{results.length}개</span>의 기록
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-md border border-gray-300">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-[#3d7a5e]">
                  <th className="py-2 px-3 text-center text-xs font-semibold text-white border-r border-gray-300">
                    과목
                  </th>
                  <th className="py-2 px-3 text-center text-xs font-semibold text-white border-r border-gray-300">
                    제목
                  </th>
                  <th className="py-2 px-3 text-center text-xs font-semibold text-white border-r border-gray-300">
                    날짜
                  </th>
                  <th className="py-2 px-3 text-center text-xs font-semibold text-white border-r border-gray-300">
                    점수
                  </th>
                  <th className="py-2 px-3 text-center text-xs font-semibold text-white border-r border-gray-300">
                    정답수
                  </th>
                  <th className="py-2 px-3 text-center text-xs font-semibold text-white w-12">
                    삭제
                  </th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => {
                  const isPassed = result.score >= 60;
                  return (
                    <tr
                      key={result.id}
                      className="bg-white hover:bg-primary-50/30 cursor-pointer border-b border-gray-300 last:border-b-0"
                      onClick={() => handleViewResult(result)}
                    >
                      <td className="py-2 px-3 text-center text-xs text-gray-800 font-medium">
                        {result.subject}
                      </td>
                      <td className="py-2 px-3 text-center text-xs text-gray-800">
                        {result.quiz.questions[0]?.title || result.textbook || '-'}
                      </td>
                      <td className="py-2 px-3 text-center text-xs text-gray-800">
                        {formatDate(result.date)}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold ${
                          isPassed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {result.score}점
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center text-xs text-gray-800">
                        {result.correctCount}/{result.totalCount}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteConfirm(result.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 삭제 확인 다이얼로그 */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>풀이 기록 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 풀이 기록을 삭제하시겠습니까?
              <br />
              삭제된 기록은 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
