import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface SubjectTypeBadgeProps {
  strategicType: string;
  rankOrder: number;
  className?: string;
}

export function SubjectTypeBadge({ strategicType, rankOrder, className }: SubjectTypeBadgeProps) {
  const getTypeInfo = () => {
    // "전략과목1" → "전략 1 (1순위)" 형식으로 변환
    const extractLabel = (keyword: string) => {
      const match = strategicType.match(new RegExp(`${keyword}과목?(\\d+)`));
      if (match) {
        return `${keyword} ${match[1]} (${rankOrder}순위)`;
      }
      return `${keyword} (${rankOrder}순위)`;
    };

    if (strategicType.includes('전략')) {
      return {
        label: extractLabel('전략'),
        className: 'bg-primary-100 text-primary-700 border-primary-300'
      };
    } else if (strategicType.includes('취약')) {
      return {
        label: extractLabel('취약'),
        className: 'bg-secondary-100 text-secondary-700 border-secondary-300'
      };
    } else if (strategicType.includes('주요')) {
      return {
        label: extractLabel('주요'),
        className: 'bg-blue-100 text-blue-700 border-blue-300'
      };
    }

    return {
      label: strategicType || '기타',
      className: 'bg-gray-100 text-gray-700 border-gray-300'
    };
  };

  const typeInfo = getTypeInfo();

  return (
    <Badge
      variant="outline"
      className={cn(
        'text-xs px-1.5 py-0 h-4 font-medium',
        typeInfo.className,
        className
      )}
    >
      {typeInfo.label}
    </Badge>
  );
}
