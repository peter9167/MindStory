'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Eye, Users, Plus } from 'lucide-react';

interface Group {
  id: string;
  name: string;
  studentCount: number;
}

export default function TeacherGroupsPage() {
  const router = useRouter();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 그룹 생성 관련 state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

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

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      toast.error('그룹명을 입력해주세요');
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch('/api/teacher/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: newGroupName.trim() }),
      });

      if (!res.ok) {
        const error = await res.json();
        if (res.status === 409) {
          throw new Error('이미 존재하는 그룹명입니다');
        }
        throw new Error(error.error || 'Failed to create group');
      }

      toast.success('그룹이 생성되었습니다');
      setIsCreateOpen(false);
      setNewGroupName('');
      setIsLoading(true);
      fetchGroups();
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error(error instanceof Error ? error.message : '그룹 생성에 실패했습니다');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">담당 그룹</h1>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          그룹 생성
        </Button>
      </div>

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

      {/* 그룹 생성 다이얼로그 */}
      <Dialog open={isCreateOpen} onOpenChange={(open) => {
        setIsCreateOpen(open);
        if (!open) setNewGroupName('');
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>새 그룹 생성</DialogTitle>
            <DialogDescription>
              담당할 새로운 그룹(학교/학원)을 생성합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              placeholder="그룹명 (예: OO고등학교)"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isCreating) handleCreateGroup();
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              취소
            </Button>
            <Button
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleCreateGroup}
              disabled={isCreating}
            >
              {isCreating ? '생성 중...' : '생성'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
