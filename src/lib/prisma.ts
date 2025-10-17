import { PrismaClient } from '@prisma/client'

// Prisma 클라이언트 전역 인스턴스
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// 개발 환경에서 Hot Reload 시 여러 인스턴스 생성을 방지
// 싱글톤 패턴: 전역 인스턴스가 있으면 재사용, 없으면 새로 생성
export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma