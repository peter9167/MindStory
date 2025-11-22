'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, Calendar, BookOpen, Award } from 'lucide-react';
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
    <div className="space-y-4">
      {results.length === 0 ? (
        <Card className="bg-gray-50">
          <CardContent className="py-12 text-center">
            <p className="text-gray-600">아직 풀이 기록이 없습니다.</p>
            <p className="text-sm text-gray-500 mt-2">문제를 풀고 제출하면 여기에 기록됩니다.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="text-sm text-gray-600 mb-2">
            총 <span className="font-semibold text-gray-900">{results.length}개</span>의 풀이 기록
          </div>
          {results.map((result) => (
            <Card
              key={result.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleViewResult(result)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary-600" />
                      {result.subject}
                      {result.textbook && (
                        <span className="text-sm font-normal text-gray-600">
                          - {result.textbook}
                        </span>
                      )}
                    </CardTitle>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirm(result.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span className="text-gray-700">{formatDate(result.date)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Award className="h-4 w-4 text-gray-500" />
                    <span
                      className={`font-semibold ${
                        result.score >= 60 ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {result.score}점
                    </span>
                  </div>
                  <div className="text-sm text-gray-600">
                    정답: {result.correctCount}/{result.totalCount}
                  </div>
                  <div className="text-sm text-gray-500 text-right sm:text-left">
                    {formatDateTime(result.solvedAt)}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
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
