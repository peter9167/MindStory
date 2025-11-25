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
import { toast } from 'sonner';
import { ArrowLeft, Plus, Trash2, Search, Eye, BookOpen } from 'lucide-react';

interface Student {
  id: string;
  email: string;
  name: string;
  school: string | null;
  grade: string | null;
  sessionCount: number;
  joinedAt: string;
}

interface SearchUser {
  id: string;
  email: string;
  name: string;
  school: string | null;
  grade: string | null;
}

export default function TeacherGroupDetailPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = use(params);
  const router = useRouter();
  const [groupName, setGroupName] = useState('');
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // 학생 추가 관련 state
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentSearchResults, setStudentSearchResults] = useState<SearchUser[]>([]);
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [isAddingStudent, setIsAddingStudent] = useState(false);
  const [hasSearchedStudent, setHasSearchedStudent] = useState(false);
  const [removeStudent, setRemoveStudent] = useState<Student | null>(null);
  const [isRemovingStudent, setIsRemovingStudent] = useState(false);

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/teacher/groups/${groupId}/students`, {
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Failed to fetch students');

      const data = await res.json();
      setStudents(data.students);

      // 그룹 이름 가져오기
      const groupsRes = await fetch('/api/teacher/groups', {
        credentials: 'include',
      });
      if (groupsRes.ok) {
        const groupsData = await groupsRes.json();
        const group = groupsData.groups.find((g: { id: string }) => g.id === groupId);
        if (group) setGroupName(group.name);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error('학생 목록을 불러오는데 실패했습니다');
    } finally {
      setIsLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleSearchStudent = async () => {
    if (!studentSearch.trim() || studentSearch.length < 3) {
      toast.error('최소 3자 이상 입력해주세요');
      return;
    }

    setIsSearchingStudent(true);
    setHasSearchedStudent(true);
    try {
      const res = await fetch(`/api/users/search?email=${encodeURIComponent(studentSearch)}`, {
        credentials: 'include',
      });

      if (!res.ok) throw new Error('Failed to search users');

      const data = await res.json();
      // 이미 그룹에 속한 학생 제외
      const existingStudentIds = students.map(s => s.id);
      const filtered = data.users.filter((u: SearchUser) => !existingStudentIds.includes(u.id));
      setStudentSearchResults(filtered);
    } catch (error) {
      console.error('Error searching students:', error);
      toast.error('검색에 실패했습니다');
    } finally {
      setIsSearchingStudent(false);
    }
  };

  const handleAddStudent = async (userId: string) => {
    setIsAddingStudent(true);
    try {
      const res = await fetch(`/api/teacher/groups/${groupId}/students`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userId }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to add student');
      }

      toast.success('학생이 추가되었습니다');
      setIsAddStudentOpen(false);
      setStudentSearch('');
      setStudentSearchResults([]);
      setHasSearchedStudent(false);
      fetchStudents();
    } catch (error) {
      console.error('Error adding student:', error);
      toast.error(error instanceof Error ? error.message : '학생 추가에 실패했습니다');
    } finally {
      setIsAddingStudent(false);
    }
  };

  const handleRemoveStudent = async () => {
    if (!removeStudent) return;

    setIsRemovingStudent(true);
    try {
      const res = await fetch(`/api/teacher/groups/${groupId}/students/${removeStudent.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to remove student');
      }

      toast.success('학생이 그룹에서 제거되었습니다');
      setRemoveStudent(null);
      fetchStudents();
    } catch (error) {
      console.error('Error removing student:', error);
      toast.error(error instanceof Error ? error.message : '학생 제거에 실패했습니다');
    } finally {
      setIsRemovingStudent(false);
    }
  };

  return (
    <div>
      {/* 헤더 */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="sm" onClick={() => router.push('/teacher/groups')}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          목록
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">{groupName || '그룹'}</h1>
      </div>

      {/* 학생 추가 버튼 */}
      <div className="flex justify-end mb-4">
        <Button onClick={() => setIsAddStudentOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          학생 추가
        </Button>
      </div>

      {/* 학생 테이블 */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#3d7a5e]">
              <TableHead className="text-white">이메일</TableHead>
              <TableHead className="text-white">이름</TableHead>
              <TableHead className="text-white">학교</TableHead>
              <TableHead className="text-white">학년</TableHead>
              <TableHead className="text-white text-center">세션 수</TableHead>
              <TableHead className="text-white text-center">액션</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8">
                  <div className="w-6 h-6 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  등록된 학생이 없습니다
                </TableCell>
              </TableRow>
            ) : (
              students.map((student) => (
                <TableRow key={student.id} className="hover:bg-primary-50/30">
                  <TableCell className="font-medium">{student.email}</TableCell>
                  <TableCell>{student.name}</TableCell>
                  <TableCell>{student.school || '-'}</TableCell>
                  <TableCell>{student.grade || '-'}</TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-4 w-4 text-gray-400" />
                      {student.sessionCount}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/teacher/groups/${groupId}/students/${student.id}`)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        세션
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setRemoveStudent(student)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 학생 추가 다이얼로그 */}
      <Dialog open={isAddStudentOpen} onOpenChange={(open) => {
        setIsAddStudentOpen(open);
        if (!open) {
          setStudentSearch('');
          setStudentSearchResults([]);
          setHasSearchedStudent(false);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>학생 추가</DialogTitle>
            <DialogDescription>
              이메일로 학생을 검색하여 그룹에 추가하세요.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="이메일 검색 (최소 3자)"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="pl-10"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearchStudent();
                  }}
                />
              </div>
              <Button onClick={handleSearchStudent} disabled={isSearchingStudent}>
                {isSearchingStudent ? '검색 중...' : '검색'}
              </Button>
            </div>
            {studentSearchResults.length > 0 ? (
              <div className="border rounded-lg divide-y max-h-60 overflow-y-auto">
                {studentSearchResults.map((user) => (
                  <div
                    key={user.id}
                    className="p-3 hover:bg-gray-50 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-medium">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                      {user.school && (
                        <p className="text-xs text-gray-400">{user.school}</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleAddStudent(user.id)}
                      disabled={isAddingStudent}
                    >
                      추가
                    </Button>
                  </div>
                ))}
              </div>
            ) : hasSearchedStudent && !isSearchingStudent ? (
              <p className="text-center text-gray-500 py-4">검색 결과가 없습니다</p>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddStudentOpen(false)}>
              닫기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 학생 제거 확인 다이얼로그 */}
      <AlertDialog open={!!removeStudent} onOpenChange={() => setRemoveStudent(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>학생 제거</AlertDialogTitle>
            <AlertDialogDescription>
              {removeStudent?.name} ({removeStudent?.email})님을 그룹에서 제거하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-secondary-600 hover:bg-secondary-700"
              onClick={handleRemoveStudent}
              disabled={isRemovingStudent}
            >
              {isRemovingStudent ? '제거 중...' : '제거'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
