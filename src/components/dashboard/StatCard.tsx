interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color?: 'blue' | 'green' | 'purple' | 'orange';
}

export default function StatCard({ 
  title, 
  value, 
  icon, 
  trend, 
  color = 'blue' 
}: StatCardProps) {
  const getColorClasses = (color: string) => {
    switch (color) {
      case 'green':
        return 'bg-green-50 border-green-200';
      case 'purple':
        return 'bg-purple-50 border-purple-200';
      case 'orange':
        return 'bg-orange-50 border-orange-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const getIconColorClasses = (color: string) => {
    switch (color) {
      case 'green':
        return 'text-green-600';
      case 'purple':
        return 'text-purple-600';
      case 'orange':
        return 'text-orange-600';
      default:
        return 'text-blue-600';
    }
  };

  return (
    <div className={`p-6 rounded-lg border ${getColorClasses(color)} bg-white shadow-sm`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-full ${getColorClasses(color)}`}>
          <div className={`w-6 h-6 ${getIconColorClasses(color)}`}>
            {icon}
          </div>
        </div>
      </div>
      
      {trend && (
        <div className="mt-4 flex items-center">
          <div className={`flex items-center text-sm ${
            trend.isPositive ? 'text-green-600' : 'text-red-600'
          }`}>
            <span className="mr-1">
              {trend.isPositive ? '↗' : '↘'}
            </span>
            <span className="font-medium">{Math.abs(trend.value)}%</span>
          </div>
          <span className="text-gray-500 text-sm ml-2">
            지난 주 대비
          </span>
        </div>
      )}
    </div>
  );
}