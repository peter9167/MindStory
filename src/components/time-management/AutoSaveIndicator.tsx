'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

interface AutoSaveIndicatorProps {
  isSaving: boolean;
  lastSaved: Date | null;
  hasUnsavedChanges: boolean;
  className?: string;
}

export default function AutoSaveIndicator({ 
  isSaving, 
  lastSaved, 
  hasUnsavedChanges,
  className = "" 
}: AutoSaveIndicatorProps) {
  if (isSaving) {
    return (
      <Badge variant="outline" className={`flex items-center space-x-1 ${className}`}>
        <div className="animate-spin rounded-full h-3 w-3 border-b border-primary-600" />
        <span className="text-xs">저장 중...</span>
      </Badge>
    );
  }

  if (hasUnsavedChanges) {
    return (
      <Badge variant="outline" className={`flex items-center space-x-1 border-orange-300 text-orange-700 ${className}`}>
        <AlertCircle className="h-3 w-3" />
        <span className="text-xs">변경사항 있음</span>
      </Badge>
    );
  }

  if (lastSaved) {
    return (
      <Badge variant="secondary" className={`flex items-center space-x-1 ${className}`}>
        <CheckCircle className="h-3 w-3 text-green-600" />
        <span className="text-xs">
          {formatDistanceToNow(lastSaved, { locale: ko, addSuffix: true })} 저장됨
        </span>
      </Badge>
    );
  }

  return null;
}