import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// GET: 선생님이 담당하는 그룹의 학생들 인지학습 검사 결과 조회
export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;

    if (!token) {
      return NextResponse.json({ error: '인증이 필요합니다' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: '유효하지 않은 토큰입니다' }, { status: 401 });
    }

    // 선생님 또는 관리자 권한 확인
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { role: true },
    });

    if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
      return NextResponse.json({ error: '권한이 없습니다' }, { status: 403 });
    }

    // 쿼리 파라미터
    const searchParams = req.nextUrl.searchParams;
    const groupId = searchParams.get('groupId');
    const search = searchParams.get('search') || '';

    // 담당 그룹 ID 목록 가져오기
    let groupIds: string[] = [];

    if (user.role === 'admin') {
      // 관리자는 모든 그룹
      const allGroups = await prisma.group.findMany({
        select: { id: true },
      });
      groupIds = allGroups.map((g) => g.id);
    } else {
      // 선생님은 담당 그룹만
      const teacherGroups = await prisma.teacherGroup.findMany({
        where: { teacherId: payload.userId },
        select: { groupId: true },
      });
      groupIds = teacherGroups.map((tg) => tg.groupId);
    }

    if (groupIds.length === 0) {
      return NextResponse.json({ assessments: [] });
    }

    // 필터링할 그룹 ID 결정
    const targetGroupIds = groupId ? [groupId] : groupIds;

    // 해당 그룹의 학생들 ID 가져오기
    const groupMemberships = await prisma.groupMembership.findMany({
      where: {
        groupId: { in: targetGroupIds },
      },
      select: { userId: true },
    });

    const studentIds = groupMemberships.map((gm) => gm.userId);

    if (studentIds.length === 0) {
      return NextResponse.json({ assessments: [] });
    }

    // 검사 결과 조회
    const assessments = await prisma.cognitiveLearningAssessment.findMany({
      where: {
        userId: { in: studentIds },
        ...(search
          ? {
              OR: [
                { userName: { contains: search, mode: 'insensitive' } },
                { userSchool: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        user: {
          select: {
            email: true,
            groupMemberships: {
              where: {
                groupId: { in: targetGroupIds },
              },
              include: {
                group: {
                  select: { name: true },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedAssessments = assessments.map((assessment) => ({
      id: assessment.id,
      userId: assessment.userId,
      userName: assessment.userName,
      userSchool: assessment.userSchool,
      userEmail: assessment.user.email,
      groupName: assessment.user.groupMemberships[0]?.group.name || '-',
      abilityScores: {
        vocabulary: assessment.vocabulary,
        comprehension: assessment.comprehension,
        perceptualRepresentation: assessment.perceptualRepresentation,
        numeracy: assessment.numeracy,
        spatialPerception: assessment.spatialPerception,
        spatialReasoning: assessment.spatialReasoning,
        academicAttitude: assessment.academicAttitude,
      },
      learningStyle: assessment.learningStyle,
      answers: assessment.answers,
      createdAt: assessment.createdAt.toISOString(),
    }));

    return NextResponse.json({ assessments: formattedAssessments });
  } catch (error) {
    console.error('GET /api/teacher/cognitive-assessments error:', error);
    return NextResponse.json(
      { error: '검사 결과를 가져오는데 실패했습니다' },
      { status: 500 }
    );
  }
}
