import { Loader2 } from 'lucide-react';

export function SectionLoading() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        <p className="text-sm text-gray-500">데이터를 불러오는 중...</p>
      </div>
    </div>
  );
}
