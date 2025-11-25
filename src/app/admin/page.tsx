'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building2, GraduationCap } from 'lucide-react';

interface DashboardStats {
  totalUsers: number;
  totalGroups: number;
  totalTeachers: number;
  totalStudents: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalGroups: 0,
    totalTeachers: 0,
    totalStudents: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // 사용자 통계
        const usersRes = await fetch('/api/admin/users?limit=1', {
          credentials: 'include',
        });
        const usersData = await usersRes.json();

        // 그룹 통계
        const groupsRes = await fetch('/api/admin/groups?limit=1', {
          credentials: 'include',
        });
        const groupsData = await groupsRes.json();

        // Teacher 수 계산 (role=teacher인 사용자)
        const teachersRes = await fetch('/api/admin/users?role=teacher&limit=1', {
          credentials: 'include',
        });
        const teachersData = await teachersRes.json();

        setStats({
          totalUsers: usersData.pagination?.total || 0,
          totalGroups: groupsData.pagination?.total || 0,
          totalTeachers: teachersData.pagination?.total || 0,
          totalStudents: (usersData.pagination?.total || 0) - (teachersData.pagination?.total || 0) - 1, // admin 제외
        });
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    {
      title: '전체 사용자',
      value: stats.totalUsers,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: '그룹 (학교)',
      value: stats.totalGroups,
      icon: Building2,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: '선생님',
      value: stats.totalTeachers,
      icon: GraduationCap,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: '학생',
      value: stats.totalStudents,
      icon: Users,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">관리자 대시보드</h1>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => (
            <Card key={card.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {card.title}
                </CardTitle>
                <div className={`p-2 rounded-lg ${card.bgColor}`}>
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
