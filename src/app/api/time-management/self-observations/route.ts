import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyTokenFromRequest } from '@/lib/auth';

// GET /api/time-management/self-observations - 자기관찰 데이터 조회
export async function GET(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    // URL에서 sessionId 추출
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    const selfObservation = await prisma.selfObservation.findFirst({
      where: {
        userId: authResult.user.id,
        sessionId 
      },
      include: {
        selfObservationRecords: {
          orderBy: { createdAt: 'asc' }
        }
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    if (!selfObservation) {
      return NextResponse.json({
        success: true,
        data: null,
      });
    }

    return NextResponse.json({
      success: true,
      data: selfObservation,
    });

  } catch (error) {
    console.error('자기관찰 데이터 조회 오류:', error);
    return NextResponse.json(
      { success: false, message: '자기관찰 데이터를 불러오는데 실패했습니다.' },
      { status: 500 }
    );
  }
}

// POST /api/time-management/self-observations - 자기관찰 데이터 저장
export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyTokenFromRequest(request);
    
    if (!authResult.success || !authResult.user) {
      return NextResponse.json(
        { success: false, message: '인증이 필요합니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { observationName, observationDate, observationRecords, sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, message: 'sessionId가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!observationName?.trim()) {
      return NextResponse.json(
        { success: false, message: '관찰 이름이 필요합니다.' },
        { status: 400 }
      );
    }

    if (!observationDate) {
      return NextResponse.json(
        { success: false, message: '관찰 날짜가 필요합니다.' },
        { status: 400 }
      );
    }

    // 트랜잭션으로 자기관찰과 관련 데이터를 한 번에 처리
    const savedObservation = await prisma.$transaction(async (prisma) => {
      // 기존 자기관찰 데이터가 있는지 확인
      const existingObservation = await prisma.selfObservation.findFirst({
        where: {
          userId: authResult.user!.id,
          sessionId: sessionId
        }
      });

      let selfObservation;
      if (existingObservation) {
        // 기존 데이터 업데이트
        selfObservation = await prisma.selfObservation.update({
          where: { id: existingObservation.id },
          data: {
            observationName: observationName.trim(),
            observationDate: new Date(observationDate),
          },
        });

        // 기존 관찰 기록 삭제
        await prisma.selfObservationRecord.deleteMany({
          where: { selfObservationId: selfObservation.id }
        });
      } else {
        // 새 데이터 생성
        selfObservation = await prisma.selfObservation.create({
          data: {
            userId: authResult.user!.id,
            sessionId: sessionId,
            observationName: observationName.trim(),
            observationDate: new Date(observationDate),
          }
        });
      }

      // 관찰 기록 저장
      if (observationRecords && observationRecords.length > 0) {
        await prisma.selfObservationRecord.createMany({
          data: observationRecords.map((record: any) => ({
            selfObservationId: selfObservation.id,
            activity: record.activity?.trim() || '',
            startTime: record.startTime?.trim() || '',
            endTime: record.endTime?.trim() || '',
            satisfactionLevel: parseInt(record.satisfactionLevel) || 1,
            obstacleFactors: record.obstacleFactors?.trim() || null,
            conversionMethod: record.conversionMethod?.trim() || null
          }))
        });
      }

      return selfObservation;
    });

    // 저장된 자기관찰 데이터를 관련 데이터와 함께 조회하여 반환
    const fullSelfObservation = await prisma.selfObservation.findUnique({
      where: { id: savedObservation.id },
      include: {
        selfObservationRecords: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: fullSelfObservation,
      message: '자기관찰 데이터가 저장되었습니다.',
    });

  } catch (error) {
    console.error('자기관찰 데이터 저장 오류:', error);
    return NextResponse.json(
      { success: false, message: '자기관찰 데이터 저장에 실패했습니다.' },
      { status: 500 }
    );
  }
}