import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { HOLLAND_TYPE_CHARACTERISTICS } from '@/types/career-personality';

export async function GET() {
  try {
    // Holland Code 마스터 데이터 조회
    const hollandCodes = await prisma.hollandCodeMaster.findMany({
      orderBy: { code: 'asc' },
    });

    // 데이터가 없으면 기본 데이터 생성
    if (hollandCodes.length === 0) {
      const defaultHollandCodes = Object.entries(HOLLAND_TYPE_CHARACTERISTICS).map(([code, data]) => ({
        code,
        nameKr: data.name.split(' ')[0] || '', // '현실형' 부분만 추출
        nameEn: data.name.match(/\((.*?)\)/)?.[1] || '', // 괄호 안의 영문 추출
        description: data.description,
        characteristics: data.personality.join(', '), // personality 배열을 쉼표로 구분된 문자열로 변환
      }));

      // 기본 데이터 생성
      await prisma.hollandCodeMaster.createMany({
        data: defaultHollandCodes,
      });

      // 새로 생성된 데이터 조회
      const newHollandCodes = await prisma.hollandCodeMaster.findMany({
        orderBy: { code: 'asc' },
      });

      return NextResponse.json(newHollandCodes);
    }

    return NextResponse.json(hollandCodes);
  } catch (error) {
    console.error('Holland Code 마스터 데이터 조회 에러:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } },
      { status: 500 }
    );
  }
}