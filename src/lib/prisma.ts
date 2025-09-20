import { PrismaClient } from '@prisma/client'

// Prisma 클라이언트 전역 인스턴스
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// 개발 환경에서 Hot Reload 시 여러 인스턴스 생성을 방지
// 새로운 WeeklyTimeTable 모델을 반영하기 위해 새 인스턴스 생성
export const prisma = new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma