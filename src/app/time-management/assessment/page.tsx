'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import AssessmentIntro from '@/components/time-management/assessment/AssessmentIntro';
import AssessmentQuiz from '@/components/time-management/assessment/AssessmentQuiz';
import AssessmentResults from '@/components/time-management/assessment/AssessmentResults';
import { CategoryScores } from '@/lib/validations/assessment';
import { toast } from 'sonner';

type Step = 'loading' | 'intro' | 'quiz' | 'results';

export default function AssessmentPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [step, setStep] = useState<Step>('loading');
  const [userName, setUserName] = useState('');
  const [userGrade, setUserGrade] = useState('');
  const [categoryScores, setCategoryScores] = useState<CategoryScores | null>(null);
  const [totalScore, setTotalScore] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login');
      } else {
        checkExistingAssessment();
      }
    }
  }, [isLoading, user, router]);

  const checkExistingAssessment = async () => {
    try {
      const response = await fetch('/api/time-management/assessment', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.exists && data.assessment) {
          // 이미 진단을 완료한 경우
          setUserName(data.assessment.userName);
          setUserGrade(data.assessment.userGrade);
          setCategoryScores(data.assessment.categoryScores);
          setTotalScore(data.assessment.totalScore);
          setStep('results');
        } else {
          // 진단을 하지 않은 경우
          setUserName(user?.name || '');
          setUserGrade(user?.grade || '');
          setStep('intro');
        }
      } else {
        setStep('intro');
      }
    } catch (error) {
      console.error('Error checking assessment:', error);
      setStep('intro');
    }
  };

  const handleStart = (name: string, grade: string) => {
    setUserName(name);
    setUserGrade(grade);
    setStep('quiz');
  };

  const handleComplete = async (answers: number[]) => {
    try {
      const response = await fetch('/api/time-management/assessment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          userName,
          userGrade,
          answers,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setCategoryScores(data.assessment.categoryScores);
        setTotalScore(data.assessment.totalScore);
        setStep('results');
        toast.success('진단이 완료되었습니다!');
      } else {
        const error = await response.json();
        toast.error(error.error || '진단 저장에 실패했습니다.');
      }
    } catch (error) {
      console.error('Error saving assessment:', error);
      toast.error('진단 저장 중 오류가 발생했습니다.');
    }
  };

  if (isLoading || step === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-purple-200">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (step === 'intro') {
    return <AssessmentIntro initialName={userName} initialGrade={userGrade} onStart={handleStart} />;
  }

  if (step === 'quiz') {
    return <AssessmentQuiz onComplete={handleComplete} />;
  }

  if (step === 'results' && categoryScores) {
    return (
      <AssessmentResults
        userName={userName}
        userGrade={userGrade}
        categoryScores={categoryScores}
        totalScore={totalScore}
      />
    );
  }

  return null;
}
