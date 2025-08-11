'use client';

// React 훅과 UI 컴포넌트 import
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { User, Brain, Target, Heart, Save, Loader2, Edit, Eye } from 'lucide-react';
import { toast } from 'sonner';
import RiasecScoreInput from './RiasecScoreInput';
import RiasecRadarChart from './RiasecRadarChart';

// API 함수 import
import { 
  saveRiasecScores, 
  saveAnalysisData, 
  generateAIProfile,
  getCompleteData,
  isApiError 
} from '@/lib/api/career-personality-camp';

/**
 * 각 유형별 데이터 구조
 * @interface TypeData
 * @property {string} currentState - 현재 상태에 대한 사용자 입력
 * @property {string} selfInterpretation - 자기 해석에 대한 사용자 입력
 */
interface TypeData {
  currentState: string;
  selfInterpretation: string;
}

/**
 * 진로성격 유형 전용 데이터 구조
 * @interface CareerPersonalityData
 * @property {string} majorField - 적합한 전공계열
 * @property {string} majorDepartment - 적합한 전공학과
 * @property {string} suitableJob - 적합한 직업
 * @property {string} personalityTraits - 성격특성
 * @property {string} workTraits - 작업특성
 * @property {string} learningPreference - 선호학습
 * @property {string} comprehensiveProfile - 종합 프로파일
 */
interface CareerPersonalityData {
  majorField: string;
  majorDepartment: string;
  suitableJob: string;
  personalityTraits: string;
  workTraits: string;
  learningPreference: string;
  comprehensiveProfile: string;
}

/**
 * 전체 유형 데이터 구조
 * @interface TypesData
 * @property {CareerPersonalityData} careerPersonality - 진로 성격 유형 데이터
 * @property {TypeData} learningType - 학습 유형 데이터
 * @property {TypeData} competencyType - 역량 유형 데이터
 * @property {TypeData} generalPersonality - 일반 성격 유형 데이터
 */
interface TypesData {
  careerPersonality: CareerPersonalityData;
  learningType: TypeData;
  competencyType: TypeData;
  generalPersonality: TypeData;
}

/**
 * 자기유형 탐구 메인 컴포넌트
 * 
 * 기능:
 * - 4가지 유형(진로성격, 학습유형, 역량유형, 일반성격)에 대한 자기 탐구 인터페이스 제공
 * - RIASEC 진로성격 점수 입력 기능 통합
 * - 사용자 입력 데이터 관리 및 저장/초기화 기능
 * - 반응형 UI로 모바일과 데스크톱 환경 모두 지원
 * 
 * 주요 상태:
 * - typesData: 4가지 유형별 사용자 입력 데이터를 관리하는 메인 상태
 * 
 * 특징:
 * - 각 유형별로 '현재의 모습'과 '자기 해석' 두 영역으로 구분
 * - 진로성격 유형에서는 RIASEC 점수 입력 테이블 추가 제공
 * - 사용자 친화적인 UI/UX와 직관적인 색상 구분
 */
export default function SelfTypeExploration() {
  // 4가지 유형별 사용자 입력 데이터를 관리하는 메인 상태
  // 진로성격은 추가 필드를 가지고, 나머지는 currentState와 selfInterpretation 필드를 가짐
  const [typesData, setTypesData] = useState<TypesData>({
    careerPersonality: { 
      majorField: '', 
      majorDepartment: '', 
      suitableJob: '', 
      personalityTraits: '', 
      workTraits: '', 
      learningPreference: '', 
      comprehensiveProfile: '' 
    },
    learningType: { currentState: '', selfInterpretation: '' },
    competencyType: { currentState: '', selfInterpretation: '' },
    generalPersonality: { currentState: '', selfInterpretation: '' }
  });

  // API 관련 상태 관리
  const [currentResultId, setCurrentResultId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isProfileGenerating, setIsProfileGenerating] = useState(false);
  
  // View/Edit 모드 상태 관리
  const [isEditMode, setIsEditMode] = useState(false);
  
  // RIASEC 점수 상태 관리 - 간단하게 처리
  const [riasecScores, setRiasecScores] = useState<{
    personality: { R: number; I: number; A: number; S: number; E: number; C: number };
    ability: { R: number; I: number; A: number; S: number; E: number; C: number };
    total: { R: number; I: number; A: number; S: number; E: number; C: number };
    careerCode: string;
  } | null>(null);
  
  // 유효한 점수인지 확인 - 모든 필드가 0보다 커야 함
  const hasValidRiasecScores = riasecScores ? 
    Object.values(riasecScores.personality).every(score => score > 0) &&
    Object.values(riasecScores.ability).every(score => score > 0) : false;

  // 컴포넌트 마운트 시 기존 데이터 로드
  useEffect(() => {
    loadExistingData();
  }, []);

  // 기존 저장된 데이터 로드 함수
  const loadExistingData = async () => {
    try {
      setIsLoading(true);
      const response = await getCompleteData(true);
      
      if (response.success && response.data) {
        const data = response.data;
        setCurrentResultId(data.resultId);
        
        // RIASEC 점수 데이터 로드
        if (data.scores) {
          setRiasecScores({
            personality: data.scores.personality,
            ability: data.scores.ability,
            total: data.scores.total,
            careerCode: data.careerCode
          });
        }
        
        // 분석 데이터 로드
        if (data.analysis) {
          const analysisData = {
            majorField: data.analysis?.majorField || '',
            majorDepartment: data.analysis?.majorDepartment || '',
            suitableJob: data.analysis?.suitableJob || '',
            personalityTraits: data.analysis?.personalityTraits || '',
            workTraits: data.analysis?.workTraits || '',
            learningPreference: data.analysis?.learningPreference || '',
            comprehensiveProfile: data.analysis?.comprehensiveProfile || ''
          };
          
          setTypesData(prev => ({
            ...prev,
            careerPersonality: analysisData
          }));
          
          // 데이터가 있으면 View 모드로 시작
          const hasData = Object.values(analysisData).some(value => value.trim() !== '');
          if (hasData) {
            setIsEditMode(false);
          }
        }
      }
    } catch (error) {
      if (isApiError(error)) {
        console.warn('기존 데이터 없음:', error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 4가지 유형별 설정 정보를 담은 배열
  // 각 유형의 UI 표시 정보, 아이콘, 색상 등을 정의
  const typeConfigs = [
    {
      key: 'careerPersonality' as keyof TypesData, // 상태 객체의 키와 매칭
      title: '진로 성격',
      icon: <Target className="h-5 w-5" />, // 목표/타겟 아이콘으로 진로 방향성 표현
      description: '진로 선택과 직업적 성향에 대한 분석',
      color: 'bg-blue-500' // 파란색으로 전문성과 신뢰감 표현
    },
    {
      key: 'learningType' as keyof TypesData,
      title: '학습 유형',
      icon: <Brain className="h-5 w-5" />, // 뇌 아이콘으로 학습과 인지 과정 표현
      description: '개인의 학습 방식과 선호하는 학습 전략',
      color: 'bg-green-500' // 초록색으로 성장과 발전 표현
    },
    {
      key: 'competencyType' as keyof TypesData,
      title: '역량 유형',
      icon: <User className="h-5 w-5" />, // 사용자 아이콘으로 개인의 능력 표현
      description: '개인의 핵심 역량과 강점 영역',
      color: 'bg-purple-500' // 보라색으로 창의성과 특별함 표현
    },
    {
      key: 'generalPersonality' as keyof TypesData,
      title: '일반 성격 유형',
      icon: <Heart className="h-5 w-5" />, // 하트 아이콘으로 감정과 성격 표현
      description: '기본적인 성격 특성과 행동 패턴',
      color: 'bg-orange-500' // 주황색으로 활력과 따뜻함 표현
    }
  ];

  /**
   * 특정 유형의 특정 필드 데이터를 업데이트하는 함수
   * 불변성을 유지하면서 중첩된 객체 상태를 안전하게 업데이트
   * 
   * @param {keyof TypesData} typeKey - 업데이트할 유형 (careerPersonality, learningType 등)
   * @param {string} field - 업데이트할 필드
   * @param {string} value - 새로운 값
   */
  const updateTypeData = (typeKey: keyof TypesData, field: string, value: string) => {
    setTypesData(prev => ({
      ...prev, // 기존 상태 유지
      [typeKey]: {
        ...prev[typeKey], // 해당 유형의 기존 데이터 유지
        [field]: value // 특정 필드만 새 값으로 업데이트
      }
    }));
  };


  /**
   * RIASEC 점수 변경 시 호출되는 콜백
   */
  const handleRiasecScoresChange = useCallback((scores: {
    personality: { R: number; I: number; A: number; S: number; E: number; C: number };
    ability: { R: number; I: number; A: number; S: number; E: number; C: number };
    total: { R: number; I: number; A: number; S: number; E: number; C: number };
    careerCode: string;
  }) => {
    setRiasecScores(scores);
  }, []);

  /**
   * 전체 데이터를 한번에 저장하는 통합 저장 함수
   */
  const handleSaveAll = async () => {
    if (!riasecScores || !hasValidRiasecScores) {
      toast.error('먼저 RIASEC 점수를 모두 입력해주세요.');
      return;
    }

    try {
      setIsLoading(true);
      toast.loading('모든 데이터를 저장하고 있습니다...');
      
      // 1. RIASEC 점수 저장하여 결과 생성
      const riasecResponse = await saveRiasecScores({
        personality: riasecScores.personality,
        ability: riasecScores.ability
      });
      
      if (riasecResponse.success && riasecResponse.data) {
        const resultId = riasecResponse.data.resultId;
        setCurrentResultId(resultId);
        
        // 2. 분석 데이터가 있으면 저장 (종합 프로파일 포함)
        const career = typesData.careerPersonality;
        const hasAnalysisData = career.majorField || career.majorDepartment || 
          career.suitableJob || career.personalityTraits || 
          career.workTraits || career.learningPreference || career.comprehensiveProfile;
        
        if (hasAnalysisData) {
          await saveAnalysisData(resultId, {
            majorField: career.majorField || undefined,
            majorDepartment: career.majorDepartment || undefined,
            suitableJob: career.suitableJob || undefined,
            personalityTraits: career.personalityTraits || undefined,
            workTraits: career.workTraits || undefined,
            learningPreference: career.learningPreference || undefined,
            comprehensiveProfile: career.comprehensiveProfile || undefined
          });
        }
        
        toast.dismiss();
        toast.success(`진로코드 "${riasecResponse.data.careerCode}" 포함 모든 데이터 저장 완료!`);
      }
    } catch (error) {
      toast.dismiss();
      if (isApiError(error)) {
        toast.error(`저장 실패: ${error.message}`);
      } else {
        toast.error('저장 중 오류가 발생했습니다.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * AI 종합 프로파일을 자동 생성하는 함수
   */
  const handleGenerateProfile = async () => {
    if (!currentResultId) {
      toast.error('먼저 RIASEC 점수를 입력해주세요.');
      return;
    }

    // 필수 분석 데이터 확인
    const career = typesData.careerPersonality;
    const requiredFields = [
      { field: career.majorField, name: '전공계열' },
      { field: career.majorDepartment, name: '전공학과' },
      { field: career.suitableJob, name: '적합한 직업' },
      { field: career.personalityTraits, name: '성격특성' },
      { field: career.workTraits, name: '작업특성' },
      { field: career.learningPreference, name: '선호학습' }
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
        
        setTypesData(prev => ({
          ...prev,
          careerPersonality: {
            ...prev.careerPersonality,
            comprehensiveProfile: profile
          }
        }));
        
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
    <div className="container mx-auto px-4 py-8">
      {/* 페이지 헤더 섹션 - 카테고리, 제목, 설명을 중앙 정렬로 표시 */}
      <div className="text-center mb-8">
        {/* 카테고리 배지 - 사용자에게 현재 섹션을 명확히 표시 */}
        <Badge variant="outline" className="mb-4">
          자기역량강화
        </Badge>
        {/* 메인 제목과 View/Edit 토글 버튼 */}
        <div className="flex items-center justify-center mb-4 space-x-4">
          <h1 className="text-3xl font-bold text-gray-900">
            자기유형 탐구 Ⅰ
          </h1>
          {/* View/Edit 토글 버튼 */}
          <Button
            onClick={() => setIsEditMode(!isEditMode)}
            variant="outline"
            size="sm"
            className="flex items-center space-x-2"
          >
            {isEditMode ? (
              <>
                <Eye className="h-4 w-4" />
                <span>View</span>
              </>
            ) : (
              <>
                <Edit className="h-4 w-4" />
                <span>Edit</span>
              </>
            )}
          </Button>
        </div>
        {/* 활동 설명 - 목적과 활용 방법을 간결하게 안내 */}
        <p className="text-gray-600 max-w-2xl mx-auto">
          자신의 다양한 유형을 탐구하고 이해하여 개인의 성장과 발전을 위한 기초 자료로 활용하세요.
        </p>
      </div>

      {/* 활동 목표 및 방법 안내 카드 - 사용자에게 활동의 목적과 방법을 명확히 제시 */}
      <Card className="mb-8">
        <CardContent className="space-y-4">
          {/* 활동목표 섹션 - 파란색 배경으로 중요도 강조 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동목표</h4>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700 leading-relaxed">
                ① 개인의 성향 및 관심사를 파악하여, 적절한 직업이나 진로설정을 모색하여, 진로 선택과 방향성을 찾을 수 있다.
              </p>
              <p className="text-sm text-gray-700 leading-relaxed mt-2">
                ② 여러 유형의 지능 영역을 확인하여 자신의 강점의 영역을 파악하거나 각각의 능력을 최대한 발휘할 수 있는 분야를 찾을 수 있다.
              </p>
            </div>
          </div>
          {/* 활동방법 섹션 - 초록색 배경으로 실행 방법 강조 */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2">활동방법</h4>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-gray-700">
                각각의 영역별로 활동을 기록하고, 스스로 분석한 내용을 기록하여 나를 활동을 수행한다.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4가지 유형별 탐구 섹션 - 각 유형을 개별 카드로 구성하여 명확히 구분 */}
      <div className="space-y-6">
        {typeConfigs.map((config) => (
          <Card key={config.key} className="overflow-hidden">
            {/* 각 유형의 헤더 - 아이콘, 제목, 설명으로 구성 */}
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center space-x-3">
                {/* 유형별 색상 아이콘으로 시각적 구분 */}
                <div className={`p-2 rounded-lg ${config.color} text-white`}>
                  {config.icon}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{config.title}</h3>
                  <p className="text-sm text-gray-500 font-normal">{config.description}</p>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* 진로 성격 유형에만 RIASEC 점수 입력 테이블을 조건부 렌더링 */}
              {config.key === 'careerPersonality' && (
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
              )}
              
              {/* 진로성격은 새로운 필드들, 나머지 유형은 기존 필드들 */}
              {config.key === 'careerPersonality' ? (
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
                            value={typesData.careerPersonality.majorField}
                            onChange={(e) => updateTypeData('careerPersonality', 'majorField', e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        ) : (
                          <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                            {typesData.careerPersonality.majorField || '내용이 입력되지 않았습니다.'}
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
                            value={typesData.careerPersonality.majorDepartment}
                            onChange={(e) => updateTypeData('careerPersonality', 'majorDepartment', e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        ) : (
                          <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                            {typesData.careerPersonality.majorDepartment || '내용이 입력되지 않았습니다.'}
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
                            value={typesData.careerPersonality.suitableJob}
                            onChange={(e) => updateTypeData('careerPersonality', 'suitableJob', e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        ) : (
                          <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                            {typesData.careerPersonality.suitableJob || '내용이 입력되지 않았습니다.'}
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
                            value={typesData.careerPersonality.personalityTraits}
                            onChange={(e) => updateTypeData('careerPersonality', 'personalityTraits', e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        ) : (
                          <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                            {typesData.careerPersonality.personalityTraits || '내용이 입력되지 않았습니다.'}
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
                            value={typesData.careerPersonality.workTraits}
                            onChange={(e) => updateTypeData('careerPersonality', 'workTraits', e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        ) : (
                          <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                            {typesData.careerPersonality.workTraits || '내용이 입력되지 않았습니다.'}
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
                            value={typesData.careerPersonality.learningPreference}
                            onChange={(e) => updateTypeData('careerPersonality', 'learningPreference', e.target.value)}
                            className="min-h-[120px] resize-none"
                          />
                        ) : (
                          <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
                            {typesData.careerPersonality.learningPreference || '내용이 입력되지 않았습니다.'}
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
                          value={typesData.careerPersonality.comprehensiveProfile}
                          onChange={(e) => updateTypeData('careerPersonality', 'comprehensiveProfile', e.target.value)}
                          className="min-h-[150px] resize-none bg-amber-50/50 border-amber-200"
                        />
                      ) : (
                        <div className="min-h-[150px] p-4 bg-amber-50/50 rounded-md border border-amber-200 text-sm text-gray-700 whitespace-pre-wrap">
                          {typesData.careerPersonality.comprehensiveProfile || '종합 프로파일이 생성되지 않았습니다.'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* 기존 유형들 (학습유형, 역량유형, 일반성격)은 기존 필드 유지 */
                <div className="grid md:grid-cols-2 gap-6">
                  {/* 현재의 모습 입력 영역 - 파란색 점으로 시각적 구분 */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <h4 className="font-medium text-gray-800">현재의 모습</h4>
                    </div>
                    <Textarea
                      placeholder={`${config.title}에 대한 현재 상태를 자유롭게 적어보세요...`}
                      value={(typesData[config.key] as TypeData).currentState}
                      onChange={(e) => updateTypeData(config.key, 'currentState', e.target.value)}
                      className="min-h-[120px] resize-none"
                    />
                  </div>

                  {/* 자기 해석 입력 영역 - 초록색 점으로 시각적 구분 */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <h4 className="font-medium text-gray-800">자기 해석</h4>
                    </div>
                    <Textarea
                      placeholder={`${config.title}에 대한 자기 분석과 해석을 적어보세요...`}
                      value={(typesData[config.key] as TypeData).selfInterpretation}
                      onChange={(e) => updateTypeData(config.key, 'selfInterpretation', e.target.value)}
                      className="min-h-[120px] resize-none"
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 페이지 하단 통합 저장 버튼 - Edit 모드에서만 표시 */}
      {isEditMode && (
        <div className="flex justify-center mt-8">
          <Button 
            onClick={handleSaveAll}
            disabled={isLoading || !hasValidRiasecScores}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 px-8 py-3 text-base font-medium"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                <span>저장 중...</span>
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                <span>전체 저장하기</span>
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}