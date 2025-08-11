import { NextRequest, NextResponse } from 'next/server'
import { getOAuthAuthorizationUrl, generateState, type OAuthProvider } from '@/lib/oauth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider: providerParam } = await params
    const provider = providerParam as OAuthProvider

    // 지원하는 OAuth 제공자 확인
    if (!['google', 'kakao', 'naver'].includes(provider)) {
      return NextResponse.json(
        { error: { code: 'INVALID_PROVIDER', message: '지원하지 않는 OAuth 제공자입니다' } },
        { status: 400 }
      )
    }

    // CSRF 방지용 state 생성
    const state = generateState()
    
    // OAuth 인증 URL 생성
    const redirectUrl = getOAuthAuthorizationUrl(provider, state)

    // state를 쿠키에 저장 (5분간 유효)
    const response = NextResponse.json({ redirectUrl })
    response.cookies.set(`oauth_state_${provider}`, state, {
      httpOnly: true,
      secure: false, // HTTP에서도 작동하도록 변경
      sameSite: 'lax',
      maxAge: 300, // 5분
      path: '/' // 전체 도메인에서 접근 가능
    })

    return response

  } catch (error) {
    console.error('OAuth 인증 URL 생성 실패:', error)
    return NextResponse.json(
      { 
        error: { 
          code: 'INTERNAL_SERVER_ERROR', 
          message: 'OAuth 인증 URL 생성에 실패했습니다' 
        } 
      },
      { status: 500 }
    )
  }
}