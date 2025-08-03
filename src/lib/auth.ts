import jwt, { SignOptions } from 'jsonwebtoken'
import { User } from '@/../generated/prisma'

// JWT 토큰 관련 타입
export interface JWTPayload {
  userId: string
  email: string
  type: 'access' | 'refresh'
}

// Access Token 생성
export function generateAccessToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    type: 'access'
  }

  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_ACCESS_TOKEN_EXPIRY || '1h'
  } as SignOptions)
}

// Refresh Token 생성
export function generateRefreshToken(user: User): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    type: 'refresh'
  }

  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_REFRESH_TOKEN_EXPIRY || '14d'
  } as SignOptions)
}

// JWT 토큰 검증
export function verifyToken(token: string): JWTPayload | null {
  try {
    const secret = process.env.JWT_SECRET
    if (!secret) {
      throw new Error('JWT_SECRET environment variable is not set')
    }
    
    const decoded = jwt.verify(token, secret) as JWTPayload
    return decoded
  } catch {
    return null
  }
}

// Authorization 헤더에서 토큰 추출
export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  return authHeader.substring(7) // "Bearer " 제거
}