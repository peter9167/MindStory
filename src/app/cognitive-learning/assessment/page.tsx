'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import CognitiveLearningIntro from '@/components/cognitive-learning/CognitiveLearningIntro';
import CognitiveLearningQuiz from '@/components/cognitive-learning/CognitiveLearningQuiz';
import CognitiveLearningResults from '@/components/cognitive-learning/CognitiveLearningResults';
import { cognitiveQuestions, styleQuestions, type AbilityKey, type LearningStyleKey } from '@/lib/data/cognitive-questions';

type Step = 'loading' | 'intro' | 'quiz' | 'results';

interface AssessmentResult {
  id: string;
  userId: string;
  userName: string;
  userSchool: string;
  abilityScores: Record<AbilityKey, number>;
  learningStyle: LearningStyleKey;
  answers: number[];
  createdAt: string;
}

export default function CognitiveLearningAssessmentPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('loading');
  const [userName, setUserName] = useState('');
  const [userSchool, setUserSchool] = useState('');
  const [answers, setAnswers] = useState<number[]>(new Array(42).fill(0));
  const [result, setResult] = useState<AssessmentResult | null>(null);

  useEffect(() => {
    checkExistingAssessment();
  }, []);

  const checkExistingAssessment = async () => {
    try {
      const response = await fetch('/api/cognitive-learning/assessment');
      const data = await response.json();

      if (data.assessment) {
        // 이미 완료한 경우 결과 화면으로
        setResult(data.assessment);
        setUserName(data.assessment.userName);
        setUserSchool(data.assessment.userSchool);
        setAnswers(data.assessment.answers);
        setStep('results');
      } else {
        // 새로운 검사 - 사용자 정보 가져오기
        const userResponse = await fetch('/api/user/me');
        if (userResponse.ok) {
          const userData = await userResponse.json();
          if (userData.user) {
            setUserName(userData.user.name || '');
            setUserSchool(userData.user.school || '');
          }
        }
        setStep('intro');
      }
    } catch (error) {
      console.error('Error checking assessment:', error);
      setStep('intro');
    }
  };

  const handleStart = () => {
    setStep('quiz');
  };

  const handleAnswerChange = (questionIndex: number, value: number) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = value;
    setAnswers(newAnswers);
  };

  const handleQuizComplete = async () => {
    try {
      const response = await fetch('/api/cognitive-learning/assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName,
          userSchool,
          answers,
        }),
      });

      if (!response.ok) {
        throw new Error('검사 저장 실패');
      }

      const data = await response.json();
      setResult(data.assessment);
      setStep('results');
      toast.success('검사가 완료되었습니다!');
    } catch (error) {
      console.error('Error saving assessment:', error);
      toast.error('검사 저장 중 오류가 발생했습니다');
    }
  };

  const handleRetake = () => {
    setAnswers(new Array(42).fill(0));
    setStep('intro');
  };

  // 학습유형 점수 계산 (결과 화면용)
  const calculateStyleScores = (): Record<LearningStyleKey, number> => {
    if (!result) return {} as Record<LearningStyleKey, number>;

    const styleScores: Record<LearningStyleKey, number> = {
      협동형: 0,
      순차형: 0,
      직관형: 0,
      감성형: 0,
      잠재형: 0,
      통합형: 0,
    };

    Object.entries(styleQuestions).forEach(([style, questionIds]) => {
      let total = 0;
      let count = 0;

      questionIds.forEach((qId) => {
        const q = cognitiveQuestions.find((q) => q.id === qId);
        if (q) {
          const answerIndex = qId - 1;
          let score = result.answers[answerIndex];

          if (q.reverse) {
            score = 5 - score;
          }

          total += score;
          count++;
        }
      });

      styleScores[style as LearningStyleKey] = count > 0 ? Math.round(((total / (count * 4)) * 100)) : 0;
    });

    return styleScores;
  };

  if (step === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-950 via-violet-900 to-fuchsia-900 flex items-center justify-center">
        <div className="text-white text-xl">검사 정보를 불러오는 중...</div>
      </div>
    );
  }

  if (step === 'intro') {
    return (
      <CognitiveLearningIntro
        userName={userName}
        userSchool={userSchool}
        onNameChange={setUserName}
        onSchoolChange={setUserSchool}
        onStart={handleStart}
      />
    );
  }

  if (step === 'quiz') {
    return (
      <CognitiveLearningQuiz
        answers={answers}
        onAnswerChange={handleAnswerChange}
        onComplete={handleQuizComplete}
      />
    );
  }

  if (step === 'results' && result) {
    return (
      <CognitiveLearningResults
        userName={result.userName}
        userSchool={result.userSchool}
        abilityScores={result.abilityScores}
        learningStyle={result.learningStyle}
        styleScores={calculateStyleScores()}
        onRetake={handleRetake}
      />
    );
  }

  return null;
}
