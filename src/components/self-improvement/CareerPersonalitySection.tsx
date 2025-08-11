'use client';

import { useState, useCallback } from 'react';
import { CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import RiasecScoreInput from './RiasecScoreInput';
import RiasecRadarChart from './RiasecRadarChart';

// API 함수 import
import { 
  generateAIProfile,
  isApiError 
} from '@/lib/api/career-personality-camp';

/**
 * 진로성격 유형 전용 데이터 구조
 */
export interface CareerPersonalityData {
  majorField: string;
  majorDepartment: string;
  suitableJob: string;
  personalityTraits: string;
  workTraits: string;
  learningPreference: string;
  comprehensiveProfile: string;
}

/**
 * RIASEC 점수 타입
 */
interface RiasecScores {
  personality: { R: number; I: number; A: number; S: number; E: number; C: number };
  ability: { R: number; I: number; A: number; S: number; E: number; C: number };
  total: { R: number; I: number; A: number; S: number; E: number; C: number };
  careerCode: string;
}

interface CareerPersonalitySectionProps {
  data: CareerPersonalityData;
  riasecScores: RiasecScores | null;
  isEditMode: boolean;
  isLoading: boolean;
  currentResultId: number | null;
  onDataChange: (field: string, value: string) => void;
  onRiasecScoresChange: (scores: RiasecScores) => void;
}

/**
 * 진로성격 섹션 컴포넌트
 * RIASEC 점수 입력, 차트 표시, 분석 필드 입력을 담당
 */
export default function CareerPersonalitySection({
  data,
  riasecScores,
  isEditMode,
  isLoading,
  currentResultId,
  onDataChange,
  onRiasecScoresChange
}: CareerPersonalitySectionProps) {
  const [isProfileGenerating, setIsProfileGenerating] = useState(false);

  // 유효한 점수인지 확인
  const hasValidRiasecScores = riasecScores ? 
    Object.values(riasecScores.personality).every(score => score > 0) &&
    Object.values(riasecScores.ability).every(score => score > 0) : false;

  /**
   * RIASEC 점수 변경 시 호출되는 콜백
   */
  const handleRiasecScoresChange = useCallback((scores: RiasecScores) => {
    onRiasecScoresChange(scores);
  }, [onRiasecScoresChange]);

  /**
   * AI 종합 프로파일을 자동 생성하는 함수
   */
  const handleGenerateProfile = async () => {
    if (!currentResultId) {
      toast.error('먼저 RIASEC 점수를 입력해주세요.');
      return;
    }

    // 필수 분석 데이터 확인
    const requiredFields = [
      { field: data.majorField, name: '전공계열' },
      { field: data.majorDepartment, name: '전공학과' },
      { field: data.suitableJob, name: '적합한 직업' },
      { field: data.personalityTraits, name: '성격특성' },
      { field: data.workTraits, name: '작업특성' },
      { field: data.learningPreference, name: '선호학습' }
    ];

    const missingFields = requiredFields.filter(({ field }) => !field || field.trim() === '');
    
    if (missingFields.length > 0) {
      toast.error(`다음 필드들을 먼저 입력해주세요: ${missingFields.map(f => f.name).join(', ')}`);
      return;
    }

    try {
      setIsProfileGenerating(true);
      toast.loading('AI가 종합 프로파일을 생성하고 있습니다...');
      
      const response = await generateAIProfile(currentResultId);
      
      if (response.success && response.data) {
        const profile = response.data.comprehensiveProfile;
        onDataChange('comprehensiveProfile', profile);
        
        toast.dismiss();
        toast.success('AI 종합 프로파일이 성공적으로 생성되었습니다!');
      }
    } catch (error) {
      toast.dismiss();
      if (isApiError(error)) {
        toast.error(`AI 생성 실패: ${error.message}`);
      } else {
        toast.error('AI 프로파일 생성 중 오류가 발생했습니다.');
      }
    } finally {
      setIsProfileGenerating(false);
    }
  };

  return (
    <CardContent>
      {/* RIASEC 점수 입력 테이블 */}
      <div className="mb-6">
        {isEditMode && (
          <RiasecScoreInput 
            onScoresSave={undefined}
            isLoading={isLoading}
            onScoresChange={handleRiasecScoresChange}
            initialScores={riasecScores || undefined}
          />
        )}
        
        {/* RIASEC 점수가 완성되면 그래프 표시 */}
        {riasecScores && hasValidRiasecScores && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <RiasecRadarChart
              personality={riasecScores.personality}
              ability={riasecScores.ability}
              total={riasecScores.total}
              careerCode={riasecScores.careerCode}
            />
          </div>
        )}
      </div>
      
      <div className="space-y-6">
        {/* 진로 분석 입력 필드들 - 3x2 그리드 레이아웃 */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* 첫 번째 열 */}
          <div className="space-y-6">
            {/* 전공계열 입력 필드 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                <h4 className="font-medium text-gray-800">진로코드에 적합한 전공계열</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="예: 공학계열, 인문사회계열, 예술체육계열, 자연과학계열, 의학계열 등"
                  value={data.majorField}
                  onChange={(e) => onDataChange('majorField', e.target.value)}
                  className="min-h-[120px] resize-none"
                />
              ) : (
                <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {data.majorField || '내용이 입력되지 않았습니다.'}
                </div>
              )}
            </div>

            {/* 전공학과 입력 필드 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full" />
                <h4 className="font-medium text-gray-800">진로코드에 적합한 전공학과</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="예: 기계공학과, 심리학과, 디자인학과, 경영학과, 컴퓨터공학과 등 구체적인 학과명"
                  value={data.majorDepartment}
                  onChange={(e) => onDataChange('majorDepartment', e.target.value)}
                  className="min-h-[120px] resize-none"
                />
              ) : (
                <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {data.majorDepartment || '내용이 입력되지 않았습니다.'}
                </div>
              )}
            </div>

            {/* 적합한 직업 입력 필드 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full" />
                <h4 className="font-medium text-gray-800">진로코드에 적합한 직업</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="예: 기계설계사, 상담사, 그래픽디자이너, 마케터, 소프트웨어개발자 등 구체적인 직업명"
                  value={data.suitableJob}
                  onChange={(e) => onDataChange('suitableJob', e.target.value)}
                  className="min-h-[120px] resize-none"
                />
              ) : (
                <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {data.suitableJob || '내용이 입력되지 않았습니다.'}
                </div>
              )}
            </div>
          </div>

          {/* 두 번째 열 */}
          <div className="space-y-6">
            {/* 성격특성 입력 필드 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-pink-500 rounded-full" />
                <h4 className="font-medium text-gray-800">진로코드에 맞는 성격특성</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="예: 꼼꼼하고 체계적, 호기심이 많고 분석적, 창의적이고 감성적, 사교적이고 협력적 등"
                  value={data.personalityTraits}
                  onChange={(e) => onDataChange('personalityTraits', e.target.value)}
                  className="min-h-[120px] resize-none"
                />
              ) : (
                <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {data.personalityTraits || '내용이 입력되지 않았습니다.'}
                </div>
              )}
            </div>

            {/* 작업특성 입력 필드 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-teal-500 rounded-full" />
                <h4 className="font-medium text-gray-800">진로코드에 맞는 작업특성</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="예: 실무중심의 구체적 작업, 탐구와 연구 중심 작업, 창작과 표현 활동, 사람과의 소통 작업 등"
                  value={data.workTraits}
                  onChange={(e) => onDataChange('workTraits', e.target.value)}
                  className="min-h-[120px] resize-none"
                />
              ) : (
                <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {data.workTraits || '내용이 입력되지 않았습니다.'}
                </div>
              )}
            </div>

            {/* 선호학습 입력 필드 */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-indigo-500 rounded-full" />
                <h4 className="font-medium text-gray-800">진로코드에 맞는 선호학습</h4>
              </div>
              {isEditMode ? (
                <Textarea
                  placeholder="예: 실습과 실험 중심 학습, 이론과 연구 중심 학습, 프로젝트 기반 창작 학습, 토론과 협업 학습 등"
                  value={data.learningPreference}
                  onChange={(e) => onDataChange('learningPreference', e.target.value)}
                  className="min-h-[120px] resize-none"
                />
              ) : (
                <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                  {data.learningPreference || '내용이 입력되지 않았습니다.'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 종합 프로파일 필드 - 별도 섹션으로 분리 */}
        <div className="mt-8 p-6 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-orange-500 rounded-full" />
                <h4 className="font-medium text-gray-800">종합 프로파일</h4>
                <span className="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded-full">
                  자동 생성됨
                </span>
              </div>
              {/* 종합 프로파일 생성 버튼 - Edit 모드에서만 표시 */}
              {isEditMode && (
                <Button
                  onClick={handleGenerateProfile}
                  disabled={!currentResultId || isProfileGenerating}
                  className="bg-amber-500 hover:bg-amber-600 disabled:bg-gray-400 text-white text-sm px-4 py-2"
                  size="sm"
                >
                  {isProfileGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      생성 중...
                    </>
                  ) : (
                    'AI 종합 프로파일 생성!'
                  )}
                </Button>
              )}
            </div>
            <div className="text-sm text-amber-700">
              위의 모든 입력 내용을 바탕으로 AI가 맞춤형 종합 프로파일을 생성합니다.
            </div>
            {isEditMode ? (
              <Textarea
                placeholder="위 필드들을 모두 입력한 후 'AI 종합 프로파일 생성!' 버튼을 클릭하면 AI가 맞춤형 종합 프로파일을 생성해드립니다..."
                value={data.comprehensiveProfile}
                onChange={(e) => onDataChange('comprehensiveProfile', e.target.value)}
                className="min-h-[150px] resize-none bg-amber-50/50 border-amber-200"
              />
            ) : (
              <div className="min-h-[150px] p-4 bg-amber-50/50 rounded-md border border-amber-200 text-sm text-gray-700 whitespace-pre-wrap">
                {data.comprehensiveProfile || '종합 프로파일이 생성되지 않았습니다.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </CardContent>
  );
}