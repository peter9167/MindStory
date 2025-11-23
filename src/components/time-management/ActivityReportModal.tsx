'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DatePicker from '@/components/ui/date-picker';

interface ActivityReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionName: string;
}

export function ActivityReportModal({ isOpen, onClose, sessionName }: ActivityReportModalProps) {
  const STORAGE_KEY = `activity-report-${sessionName}`;

  // 로컬스토리지에서 초기 데이터 로드
  const getInitialFormData = () => {
    if (typeof window === 'undefined') {
      return {
        date: new Date().toISOString().split('T')[0],
        purpose: '',
        feelingDuringProgram: '',
        feelingAfterProgram: '',
        learningDuringProgram: '',
        learningAfterProgram: '',
        usagePlan: '',
        additionalComments: '',
        finalReport: ''
      };
    }

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {
          date: new Date().toISOString().split('T')[0],
          purpose: '',
          feelingDuringProgram: '',
          feelingAfterProgram: '',
          learningDuringProgram: '',
          learningAfterProgram: '',
          usagePlan: '',
          additionalComments: '',
          finalReport: ''
        };
      }
    }
    return {
      date: new Date().toISOString().split('T')[0],
      purpose: '',
      feelingDuringProgram: '',
      feelingAfterProgram: '',
      learningDuringProgram: '',
      learningAfterProgram: '',
      usagePlan: '',
      additionalComments: '',
      finalReport: ''
    };
  };

  const [formData, setFormData] = useState(getInitialFormData);

  // formData 변경 시 로컬스토리지에 자동 저장
  useEffect(() => {
    if (typeof window !== 'undefined' && isOpen) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData));
    }
  }, [formData, STORAGE_KEY, isOpen]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const downloadTxtFile = () => {
    // 날짜를 YYYY.MM.DD 형식으로 변환
    const displayDate = formData.date.replace(/-/g, '.');

    const content = `${sessionName} 프로그램 활동보고서

1. 진행날짜: ${displayDate}

2. 참여목적: ${formData.purpose}

3. 소감
  1) 프로그램 진행하면서의 느낌: ${formData.feelingDuringProgram}
  2) 프로그램 완성 후의 느낌: ${formData.feelingAfterProgram}

4. 배움
  1) 프로그램 진행하면서의 배움: ${formData.learningDuringProgram}
  2) 프로그램 완성 후의 배움: ${formData.learningAfterProgram}

5. 활용계획
  프로그램 활동 이후의 활용 계획: ${formData.usagePlan}

6. 기타 추가하고 싶은 말
${formData.additionalComments}

7. 위 내용을 모두 종합하여 500자의 활동보고서를 완성시켜주세요
${formData.finalReport}
`;

    // Blob 생성
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    // 다운로드 링크 생성 및 클릭
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sessionName}_활동보고서_${displayDate}.txt`;
    document.body.appendChild(link);
    link.click();

    // 정리
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // 로컬스토리지 클리어
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }

    // 모달 닫기
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-bold text-gray-800">
            {sessionName} 프로그램 활동보고서
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 1. 진행날짜 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              1. 진행날짜
            </Label>
            <DatePicker
              value={formData.date}
              onChange={(value) => handleChange('date', value)}
              placeholder="날짜를 선택하세요"
              className="w-full"
            />
          </div>

          {/* 2. 참여목적 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              2. 참여목적
            </Label>
            <Textarea
              value={formData.purpose}
              onChange={(e) => handleChange('purpose', e.target.value)}
              className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
              placeholder="참여 목적을 작성해주세요"
            />
          </div>

          {/* 3. 소감 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              3. 소감
            </Label>
            <div className="space-y-3">
              <Textarea
                value={formData.feelingDuringProgram}
                onChange={(e) => handleChange('feelingDuringProgram', e.target.value)}
                className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
                placeholder="프로그램 진행하면서의 느낌을 작성해주세요"
              />
              <Textarea
                value={formData.feelingAfterProgram}
                onChange={(e) => handleChange('feelingAfterProgram', e.target.value)}
                className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
                placeholder="프로그램 완성 후의 느낌을 작성해주세요"
              />
            </div>
          </div>

          {/* 4. 배움 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              4. 배움
            </Label>
            <div className="space-y-3">
              <Textarea
                value={formData.learningDuringProgram}
                onChange={(e) => handleChange('learningDuringProgram', e.target.value)}
                className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
                placeholder="프로그램 진행하면서의 배움을 작성해주세요"
              />
              <Textarea
                value={formData.learningAfterProgram}
                onChange={(e) => handleChange('learningAfterProgram', e.target.value)}
                className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
                placeholder="프로그램 완성 후의 배움을 작성해주세요"
              />
            </div>
          </div>

          {/* 5. 활용계획 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              5. 활용계획
            </Label>
            <Textarea
              value={formData.usagePlan}
              onChange={(e) => handleChange('usagePlan', e.target.value)}
              className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
              placeholder="프로그램 활동 이후의 활용 계획을 작성해주세요"
            />
          </div>

          {/* 6. 기타 추가하고 싶은 말 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              6. 기타 추가하고 싶은 말
            </Label>
            <Textarea
              value={formData.additionalComments}
              onChange={(e) => handleChange('additionalComments', e.target.value)}
              className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[80px]"
              placeholder="기타 추가하고 싶은 말을 작성해주세요"
            />
          </div>

          {/* 7. 500자 활동보고서 */}
          <div>
            <Label className="text-sm font-semibold text-gray-700 mb-2 block">
              7. 위 내용을 모두 종합하여 500자의 활동보고서를 완성시켜주세요
            </Label>
            <Textarea
              value={formData.finalReport}
              onChange={(e) => handleChange('finalReport', e.target.value)}
              className="border-gray-700 placeholder:text-gray-500 focus-visible:ring-0 min-h-[150px]"
              placeholder="위 내용을 종합하여 500자 정도의 활동보고서를 작성해주세요"
            />
            <div className="text-xs text-gray-500 mt-1 text-right">
              {formData.finalReport.length} / 500자
            </div>
          </div>
        </div>

        {/* 버튼 */}
        <div className="flex gap-3 justify-end pt-2">
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button
            className="bg-secondary-600 hover:bg-secondary-700"
            onClick={downloadTxtFile}
          >
            다운로드
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
