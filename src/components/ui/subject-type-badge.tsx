import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface SubjectTypeBadgeProps {
  strategicType: string;
  className?: string;
}

export function SubjectTypeBadge({ strategicType, className }: SubjectTypeBadgeProps) {
  const getTypeInfo = () => {
    if (strategicType.includes('전략')) {
      return {
        label: '전략',
        className: 'bg-primary-100 text-primary-700 border-primary-300'
      };
    } else if (strategicType.includes('취약')) {
      return {
        label: '취약',
        className: 'bg-secondary-100 text-secondary-700 border-secondary-300'
      };
    } else if (strategicType.includes('주요')) {
      return {
        label: '주요',
        className: 'bg-blue-100 text-blue-700 border-blue-300'
      };
    }

    return {
      label: '기타',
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
