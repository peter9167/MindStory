'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';
import { Eye, Users } from 'lucide-react';

interface Group {
  id: string;
  name: string;
  studentCount: number;
}

export default function TeacherGroupsPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await fetch('/api/teacher/groups', {
          credentials: 'include',
        });

        if (!res.ok) throw new Error('Failed to fetch groups');

        const data = await res.json();
        setGroups(data.groups);
      } catch (error) {
        console.error('Error fetching groups:', error);
        toast.error('그룹 목록을 불러오는데 실패했습니다');
      } finally {
        setIsLoading(false);
      }
    };

    fetchGroups();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">담당 그룹</h1>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#3d7a5e]">
              <TableHead className="text-white">그룹명 (학교)</TableHead>
              <TableHead className="text-white text-center">학생 수</TableHead>
              <TableHead className="text-white text-center">액션</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8">
                  <div className="w-6 h-6 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : groups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-gray-500">
                  담당 그룹이 없습니다
                </TableCell>
              </TableRow>
            ) : (
              groups.map((group) => (
                <TableRow key={group.id} className="hover:bg-primary-50/30">
                  <TableCell className="font-medium">{group.name}</TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-4 w-4 text-gray-400" />
                      {group.studentCount}명
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push(`/teacher/groups/${group.id}`)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      학생 관리
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
