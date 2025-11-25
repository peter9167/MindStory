'use client';

import { useEffect, useState, use } from 'react';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { ArrowLeft, Eye, User, Calendar, BookOpen } from 'lucide-react';

interface Student {
  id: string;
  email: string;
  name: string;
  school: string | null;
  grade: string | null;
}

interface Session {
  id: string;
  sessionName: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  currentStep: number;
  isCompleted: boolean;
  timeManagementCompleted: boolean;
  projectPlanningCompleted: boolean;
  fixedScheduleCompleted: boolean;
  selfObservationCompleted: boolean;
  strategicSubjectsCompleted: boolean;
  learningRoadmapCompleted: boolean;
  monthlyPlanningCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function StudentSessionsPage({
  params,
}: {
  params: Promise<{ groupId: string; studentId: string }>;
}) {
  const { groupId, studentId } = use(params);
  const router = useRouter();
  const [student, setStudent] = useState<Student | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/teacher/students/${studentId}/sessions`, {
          credentials: 'include',
        });

        if (!res.ok) throw new Error('Failed to fetch sessions');

        const data = await res.json();
        setStudent(data.student);
        setSessions(data.sessions);
      } catch (error) {
        console.error('Error fetching sessions:', error);
        toast.error('세션 목록을 불러오는데 실패했습니다');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [studentId]);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('ko-KR');
  };

  const getCompletionCount = (session: Session) => {
    const steps = [
      session.timeManagementCompleted,
      session.projectPlanningCompleted,
      session.fixedScheduleCompleted,
      session.selfObservationCompleted,
      session.strategicSubjectsCompleted,
      session.learningRoadmapCompleted,
      session.monthlyPlanningCompleted,
    ];
    return steps.filter(Boolean).length;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* 헤더 */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="sm" onClick={() => router.push(`/teacher/groups/${groupId}`)}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          학생 목록
        </Button>
      </div>

      {/* 학생 정보 카드 */}
      {student && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              학생 정보
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
              <div className="min-w-0">
                <p className="text-sm text-gray-500">이름</p>
                <p className="font-medium">{student.name}</p>
              </div>
              <div className="min-w-0">
                <p className="text-sm text-gray-500">이메일</p>
                <p className="font-medium break-all">{student.email}</p>
              </div>
              <div className="min-w-0">
                <p className="text-sm text-gray-500">학교</p>
                <p className="font-medium">{student.school || '-'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-sm text-gray-500">학년</p>
                <p className="font-medium">{student.grade || '-'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 세션 목록 */}
      <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
        <BookOpen className="h-5 w-5" />
        세션 목록
      </h2>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#3d7a5e]">
              <TableHead className="text-white">세션명</TableHead>
              <TableHead className="text-white">기간</TableHead>
              <TableHead className="text-white text-center">진행 단계</TableHead>
              <TableHead className="text-white text-center">완료</TableHead>
              <TableHead className="text-white text-center">액션</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                  세션이 없습니다
                </TableCell>
              </TableRow>
            ) : (
              sessions.map((session) => (
                <TableRow key={session.id} className="hover:bg-primary-50/30">
                  <TableCell className="font-medium">
                    {session.sessionName}
                    {session.description && (
                      <p className="text-sm text-gray-500 truncate max-w-xs">
                        {session.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm text-gray-600">
                      <Calendar className="h-4 w-4" />
                      {formatDate(session.startDate)} ~ {formatDate(session.endDate)}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className="text-sm">
                      {getCompletionCount(session)} / 7
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    {session.isCompleted ? (
                      <Badge className="bg-green-100 text-green-700">완료</Badge>
                    ) : (
                      <Badge variant="outline">진행 중</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(
                          `/teacher/groups/${groupId}/students/${studentId}/sessions/${session.id}`
                        )
                      }
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      상세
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
