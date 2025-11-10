import { generateAccessToken, generateRefreshToken } from '@/lib/auth'
import {
  exchangeCodeForToken,
  getOAuthUserInfo,
  type OAuthProvider
} from '@/lib/oauth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider: providerParam } = await params
    const provider = providerParam as OAuthProvider
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    // 필수 파라미터 검증
    if (!code || !state) {
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
      return NextResponse.redirect(
        new URL('/login?error=missing_parameters', baseUrl)
      )
    }

    // 지원하는 OAuth 제공자 확인
    if (!['google', 'kakao', 'naver'].includes(provider)) {
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
      return NextResponse.redirect(
        new URL('/login?error=invalid_provider', baseUrl)
      )
    }

    // CSRF 검증 (state 확인)
    const storedState = request.cookies.get(`oauth_state_${provider}`)?.value
    console.log(`[OAuth Debug] Provider: ${provider}`)
    console.log(`[OAuth Debug] Received state: ${state}`)
    console.log(`[OAuth Debug] Stored state: ${storedState}`)
    console.log(`[OAuth Debug] Request URL: ${request.url}`)

    if (!storedState || storedState !== state) {
      console.log(`[OAuth Error] State mismatch - stored: ${storedState}, received: ${state}`)
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
      return NextResponse.redirect(
        new URL('/login?error=invalid_state', baseUrl)
      )
    }

    // 1. 인증 코드로 액세스 토큰 교환
    const accessToken = await exchangeCodeForToken(provider, code)

    // 2. 액세스 토큰으로 사용자 정보 가져오기
    const oauthUserInfo = await getOAuthUserInfo(provider, accessToken)

    if (!oauthUserInfo.email) {
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
      return NextResponse.redirect(
        new URL('/login?error=no_email', baseUrl)
      )
    }

    // 3. 데이터베이스에서 사용자 확인 또는 생성
    let user = await prisma.user.findUnique({
      where: {
        oauthProvider_oauthId: {
          oauthProvider: provider,
          oauthId: oauthUserInfo.id
        }
      }
    })

    if (!user) {
      // 새 사용자 생성
      user = await prisma.user.create({
        data: {
          email: oauthUserInfo.email,
          name: oauthUserInfo.name,
          profileImgUrl: oauthUserInfo.profileImgUrl,
          oauthProvider: provider,
          oauthId: oauthUserInfo.id,
          profileCompleted: false
        }
      })
    } else {
      // 기존 사용자 정보 업데이트 (프로필 이미지, 이름 등)
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: oauthUserInfo.name,
          profileImgUrl: oauthUserInfo.profileImgUrl
        }
      })
    }

    // 4. JWT 토큰 생성
    const jwtAccessToken = generateAccessToken(user)
    const refreshToken = generateRefreshToken(user)

    // 5. Refresh Token을 데이터베이스에 저장
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 14) // 14일 후 만료

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt
      }
    })

    // 6. 쿠키 설정 및 리다이렉트
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
    // const baseUrl = 'http://localhost:3000'
    const redirectUrl = user.profileCompleted
      ? new URL('/', baseUrl)
      : new URL('/signup/complete', baseUrl)

    const response = NextResponse.redirect(redirectUrl)

    // Access Token은 httpOnly 쿠키로 설정 (보안)
    response.cookies.set('access_token', jwtAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 4 // 4시간
    })

    // Refresh Token도 httpOnly 쿠키로 설정
    response.cookies.set('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 14 // 14일
    })

    // OAuth state 쿠키 삭제
    response.cookies.delete(`oauth_state_${provider}`)

    return response

  } catch (error) {
    console.error('OAuth 콜백 처리 실패:', error)
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
    return NextResponse.redirect(
      new URL('/login?error=auth_failed', baseUrl)
    )
  }
}