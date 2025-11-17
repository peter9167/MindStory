'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';

interface AutoSaveIndicatorProps {
  isSaving: boolean;
}

/**
 * Auto-save 상태 표시 컴포넌트 (Google Docs 스타일)
 * - 저장 중: "저장 중..." + 회전 아이콘
 * - 저장 완료: "저장됨" + 체크 아이콘 (2초간 표시)
 */
export function AutoSaveIndicator({ isSaving }: AutoSaveIndicatorProps) {
  const [showSaved, setShowSaved] = useState(false);
  const [wasSaving, setWasSaving] = useState(false);

  useEffect(() => {
    if (isSaving) {
      // 저장 중 상태
      setWasSaving(true);
      setShowSaved(false);
    } else if (wasSaving) {
      // 저장이 방금 완료됨 → "저장됨" 표시
      setShowSaved(true);
      setWasSaving(false);

      // 2초 후 자동 숨김
      const timer = setTimeout(() => {
        setShowSaved(false);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [isSaving, wasSaving]);

  return (
    <div className="flex items-center gap-1.5 text-xs text-gray-600 min-w-[80px]">
      {isSaving ? (
        <>
          <Loader2 className="h-3 w-3 animate-spin text-primary-600" />
          <span>저장 중...</span>
        </>
      ) : showSaved ? (
        <>
          <CheckCircle2 className="h-3 w-3 text-primary-600" />
          <span className="text-primary-700 font-medium">저장됨</span>
        </>
      ) : (
        // 빈 공간 유지 (레이아웃 시프트 방지)
        <span className="invisible">저장됨</span>
      )}
    </div>
  );
}
