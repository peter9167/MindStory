'use client';

import { useEffect, useState, useCallback, use } from 'react';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2, Search, Users, GraduationCap } from 'lucide-react';

interface Teacher {
  id: string;
  email: string;
  name: string;
  assignedAt: string;
}

interface Student {
  id: string;
  email: string;
  name: string;
  school: string | null;
  joinedAt: string;
}

interface GroupDetail {
  id: string;
  name: string;
  createdAt: string;
  teachers: Teacher[];
  students: Student[];
}

interface SearchUser {
  id: string;
  email: string;
  name: string;
  school: string | null;
}

export default function GroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params);
  const router = useRouter();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Teacher 추가 관련 state
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherSearchResults, setTeacherSearchResults] = useState<SearchUser[]>([]);
  const [isSearchingTeacher, setIsSearchingTeacher] = useState(false);
  const [isAddingTeacher, setIsAddingTeacher] = useState(false);
  const [hasSearchedTeacher, setHasSearchedTeacher] = useState(false);
  const [removeTeacher, setRemoveTeacher] = useState<Teacher | null>(null);
  const [isRemovingTeacher, setIsRemovingTeacher] = useState(false);

  const fetchGroup = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/groups/${groupId}`, {
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Failed to fetch group');

      const data = await res.json();
      setGroup(data);
    } catch (error) {
      console.error('Error fetching group:', error);
      toast.error('그룹 정보를 불러오는데 실패했습니다');
    } finally {
      setIsLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchGroup();
  }, [fetchGroup]);

  const handleSearchTeacher = async () => {
    if (!teacherSearch.trim() || teacherSearch.length < 3) {
      toast.error('최소 3자 이상 입력해주세요');
      return;
    }

    setIsSearchingTeacher(true);
    setHasSearchedTeacher(true);
    try {
      // 먼저 teacher role을 가진 사용자 검색
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(teacherSearch)}&role=teacher&limit=10`, {
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Failed to search users');

      const data = await res.json();
      // 이미 그룹에 속한 teacher 제외
      const existingTeacherIds = group?.teachers.map(t => t.id) || [];
      const filtered = data.users.filter((u: SearchUser) => !existingTeacherIds.includes(u.id));
      setTeacherSearchResults(filtered);
    } catch (error) {
      console.error('Error searching teachers:', error);
      toast.error('검색에 실패했습니다');
    } finally {
      setIsSearchingTeacher(false);
    }
  };

  const handleAddTeacher = async (teacherId: string) => {
    setIsAddingTeacher(true);
    try {
      const res = await fetch(`/api/admin/groups/${groupId}/teachers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ teacherId }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to add teacher');
      }

      toast.success('선생님이 추가되었습니다');
      setIsAddTeacherOpen(false);
      setTeacherSearch('');
      setTeacherSearchResults([]);
      setHasSearchedTeacher(false);
      fetchGroup();
    } catch (error) {
      console.error('Error adding teacher:', error);
      toast.error(error instanceof Error ? error.message : '선생님 추가에 실패했습니다');
    } finally {
      setIsAddingTeacher(false);
    }
  };

  const handleRemoveTeacher = async () => {
    if (!removeTeacher) return;

    setIsRemovingTeacher(true);
    try {
      const res = await fetch(`/api/admin/groups/${groupId}/teachers/${removeTeacher.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to remove teacher');
      }

      toast.success('선생님 권한이 제거되었습니다');
      setRemoveTeacher(null);
      fetchGroup();
    } catch (error) {
      console.error('Error removing teacher:', error);
      toast.error(error instanceof Error ? error.message : '선생님 권한 제거에 실패했습니다');
    } finally {
      setIsRemovingTeacher(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">그룹을 찾을 수 없습니다</p>
        <Button variant="outline" className="mt-4" onClick={() => router.push('/admin/groups')}>
          목록으로 돌아가기
        </Button>
      </div>
    );
  }

  return (
    <div>
      {/* 헤더 */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="sm" onClick={() => router.push('/admin/groups')}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          목록
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
          <p className="text-sm text-gray-500">
            생성일: {new Date(group.createdAt).toLocaleDateString('ko-KR')}
          </p>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">선생님</CardTitle>
            <GraduationCap className="h-5 w-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{group.teachers.length}명</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">학생</CardTitle>
            <Users className="h-5 w-5 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{group.students.length}명</div>
          </CardContent>
        </Card>
      </div>

      {/* 선생님 관리 */}
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">선생님 관리</CardTitle>
          <Button size="sm" onClick={() => setIsAddTeacherOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            선생님 추가
          </Button>
        </CardHeader>
        <CardContent>
          {group.teachers.length === 0 ? (
            <p className="text-center py-4 text-gray-500">등록된 선생님이 없습니다</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>이메일</TableHead>
                  <TableHead>이름</TableHead>
                  <TableHead>권한 부여일</TableHead>
                  <TableHead className="text-center">액션</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.teachers.map((teacher) => (
                  <TableRow key={teacher.id}>
                    <TableCell className="font-medium">{teacher.email}</TableCell>
                    <TableCell>{teacher.name}</TableCell>
                    <TableCell>
                      {new Date(teacher.assignedAt).toLocaleDateString('ko-KR')}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setRemoveTeacher(teacher)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 학생 목록 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">학생 목록</CardTitle>
        </CardHeader>
        <CardContent>
          {group.students.length === 0 ? (
            <p className="text-center py-4 text-gray-500">등록된 학생이 없습니다</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>이메일</TableHead>
                  <TableHead>이름</TableHead>
                  <TableHead>학교</TableHead>
                  <TableHead>가입일</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.students.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell className="font-medium">{student.email}</TableCell>
                    <TableCell>{student.name}</TableCell>
                    <TableCell>{student.school || '-'}</TableCell>
                    <TableCell>
                      {new Date(student.joinedAt).toLocaleDateString('ko-KR')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 선생님 추가 다이얼로그 */}
      <Dialog open={isAddTeacherOpen} onOpenChange={(open) => {
        setIsAddTeacherOpen(open);
        if (!open) {
          setTeacherSearch('');
          setTeacherSearchResults([]);
          setHasSearchedTeacher(false);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>선생님 추가</DialogTitle>
            <DialogDescription>
              이메일 또는 이름으로 선생님 역할을 가진 사용자를 검색하세요.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="이메일 또는 이름 검색"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  className="pl-10"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearchTeacher();
                  }}
                />
              </div>
              <Button onClick={handleSearchTeacher} disabled={isSearchingTeacher}>
                {isSearchingTeacher ? '검색 중...' : '검색'}
              </Button>
            </div>
            {teacherSearchResults.length > 0 ? (
              <div className="border rounded-lg divide-y max-h-60 overflow-y-auto">
                {teacherSearchResults.map((user) => (
                  <div
                    key={user.id}
                    className="p-3 hover:bg-gray-50 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-medium">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleAddTeacher(user.id)}
                      disabled={isAddingTeacher}
                    >
                      추가
                    </Button>
                  </div>
                ))}
              </div>
            ) : hasSearchedTeacher && !isSearchingTeacher ? (
              <p className="text-center text-gray-500 py-4">검색 결과가 없습니다</p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddTeacherOpen(false)}>
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 선생님 권한 제거 확인 다이얼로그 */}
      <AlertDialog open={!!removeTeacher} onOpenChange={() => setRemoveTeacher(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>선생님 권한 제거</AlertDialogTitle>
            <AlertDialogDescription>
              {removeTeacher?.name} ({removeTeacher?.email})님의 이 그룹에 대한 권한을 제거하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleRemoveTeacher}
              disabled={isRemovingTeacher}
            >
              {isRemovingTeacher ? '제거 중...' : '제거'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
