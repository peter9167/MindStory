'use client';

import { CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

/**
 * 일반 성격 유형 데이터 구조
 */
export interface GeneralPersonalityData {
  currentState: string;
  selfInterpretation: string;
}

interface GeneralPersonalitySectionProps {
  data: GeneralPersonalityData;
  isEditMode: boolean;
  onDataChange: (field: string, value: string) => void;
}

/**
 * 일반 성격 유형 섹션 컴포넌트
 * 현재 상태와 자기 해석 텍스트 입력을 담당
 */
export default function GeneralPersonalitySection({
  data,
  isEditMode,
  onDataChange
}: GeneralPersonalitySectionProps) {

  return (
    <CardContent>
      <div className="grid md:grid-cols-2 gap-6">
        {/* 현재의 모습 입력 영역 - 파란색 점으로 시각적 구분 */}
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full" />
            <h4 className="font-medium text-gray-800">현재의 모습</h4>
          </div>
          {isEditMode ? (
            <Textarea
              placeholder="일반 성격 유형에 대한 현재 상태를 자유롭게 적어보세요..."
              value={data.currentState}
              onChange={(e) => onDataChange('currentState', e.target.value)}
              className="min-h-[120px] resize-none"
            />
          ) : (
            <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
              {data.currentState || '내용이 입력되지 않았습니다.'}
            </div>
          )}
        </div>

        {/* 자기 해석 입력 영역 - 초록색 점으로 시각적 구분 */}
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full" />
            <h4 className="font-medium text-gray-800">자기 해석</h4>
          </div>
          {isEditMode ? (
            <Textarea
              placeholder="일반 성격 유형에 대한 자기 분석과 해석을 적어보세요..."
              value={data.selfInterpretation}
              onChange={(e) => onDataChange('selfInterpretation', e.target.value)}
              className="min-h-[120px] resize-none"
            />
          ) : (
            <div className="min-h-[120px] p-3 bg-gray-50 rounded-md border text-sm text-gray-700 whitespace-pre-wrap">
              {data.selfInterpretation || '내용이 입력되지 않았습니다.'}
            </div>
          )}
        </div>
      </div>
    </CardContent>
  );
}