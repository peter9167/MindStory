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

// NextRequest에서 토큰 추출 및 검증
export async function verifyTokenFromRequest(request: Request): Promise<{
  success: boolean;
  user?: { id: string; email: string };
  error?: string;
}> {
  try {
    // Authorization 헤더에서 토큰 추출
    const authHeader = request.headers.get('authorization');
    let token = extractTokenFromHeader(authHeader);

    // 헤더에 없으면 쿠키에서 추출
    if (!token) {
      const cookieHeader = request.headers.get('cookie');
      if (cookieHeader) {
        const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
          const [key, value] = cookie.trim().split('=');
          if (key && value) {
            acc[key] = value;
          }
          return acc;
        }, {} as Record<string, string>);
        token = cookies.access_token || null;
      }
    }

    if (!token) {
      return { success: false, error: 'No token provided' };
    }

    const payload = verifyToken(token);
    if (!payload) {
      return { success: false, error: 'Invalid token' };
    }

    return {
      success: true,
      user: {
        id: payload.userId,
        email: payload.email,
      },
    };
  } catch {
    return { success: false, error: 'Token verification failed' };
  }
}