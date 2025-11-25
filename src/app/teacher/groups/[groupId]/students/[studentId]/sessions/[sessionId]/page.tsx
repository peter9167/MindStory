'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, User } from 'lucide-react';
import SessionBasedTimeManagement from '@/components/time-management/SessionBasedTimeManagement';

interface StudentInfo {
  id: string;
  email: string;
  name: string;
  school: string | null;
  grade: string | null;
}

interface SessionInfo {
  id: string;
  sessionName: string;
  description: string | null;
}

export default function TeacherSessionDetailPage({
  params,
}: {
  params: Promise<{ groupId: string; studentId: string; sessionId: string }>;
}) {
  const { groupId, studentId, sessionId } = use(params);
  const router = useRouter();
  const [student, setStudent] = useState<StudentInfo | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // 학생 정보와 세션 정보를 병렬로 로드
        const [studentRes, sessionRes] = await Promise.all([
          fetch(`/api/teacher/students/${studentId}/sessions`, {
            credentials: 'include',
          }),
          fetch(`/api/teacher/students/${studentId}/sessions/${sessionId}`, {
            credentials: 'include',
          }),
        ]);

        if (studentRes.ok) {
          const studentData = await studentRes.json();
          setStudent(studentData.student);
        }

        if (sessionRes.ok) {
          const sessionData = await sessionRes.json();
          setSession(sessionData);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('데이터를 불러오는데 실패했습니다');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [studentId, sessionId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div>
      {/* 헤더: 뒤로가기 + 학생/세션 정보 */}
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/teacher/groups/${groupId}/students/${studentId}`)}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          세션 목록
        </Button>
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 bg-primary-100 rounded-full">
            <User className="h-5 w-5 text-primary-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {student?.name || '학생'}님의 세션
            </h1>
            <p className="text-sm text-gray-500">
              {session?.sessionName || '세션'}
              {student?.school && ` · ${student.school}`}
            </p>
          </div>
        </div>
      </div>

      {/* SessionBasedTimeManagement 컴포넌트 재사용 (선생님 뷰에서는 뒤로가기 버튼 숨김) */}
      <SessionBasedTimeManagement sessionId={sessionId} hideBackButton />
    </div>
  );
}
