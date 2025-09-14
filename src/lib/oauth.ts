import axios from 'axios'
import { v4 as uuidv4 } from 'uuid'

// OAuth 제공자 타입
export type OAuthProvider = 'google' | 'kakao' | 'naver'

// OAuth 사용자 정보 인터페이스
export interface OAuthUserInfo {
  id: string
  email: string
  name: string
  profileImgUrl?: string
}

// OAuth URL 생성 함수들
export const getOAuthAuthorizationUrl = (provider: OAuthProvider, state: string): string => {
//   const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  const baseUrl = 'http://localhost:3000';
  const redirectUri = `${baseUrl}/api/auth/callback/${provider}`
  
  switch (provider) {
    case 'google':
      const googleParams = new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'email profile',
        state,
        access_type: 'offline'
      })
      return `https://accounts.google.com/o/oauth2/v2/auth?${googleParams}`

    case 'kakao':
      const kakaoParams = new URLSearchParams({
        client_id: process.env.KAKAO_CLIENT_ID!,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'profile_nickname profile_image account_email',
        state
      })
      return `https://kauth.kakao.com/oauth/authorize?${kakaoParams}`

    case 'naver':
      const naverParams = new URLSearchParams({
        client_id: process.env.NAVER_CLIENT_ID!,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'email name profile_image',
        state
      })
      return `https://nid.naver.com/oauth2.0/authorize?${naverParams}`

    default:
      throw new Error(`지원하지 않는 OAuth 제공자입니다: ${provider}`)
  }
}

// Access Token 교환
export const exchangeCodeForToken = async (
  provider: OAuthProvider,
  code: string
): Promise<string> => {
  const baseUrl = 'http://localhost:3000'
//   const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  const redirectUri = `${baseUrl}/api/auth/callback/${provider}`

  try {
    switch (provider) {
      case 'google':
        const googleResponse = await axios.post('https://oauth2.googleapis.com/token', {
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          code,
          grant_type: 'authorization_code',
          redirect_uri: redirectUri
        })
        return googleResponse.data.access_token

      case 'kakao':
        const kakaoResponse = await axios.post(
          'https://kauth.kakao.com/oauth/token',
          new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: process.env.KAKAO_CLIENT_ID!,
            client_secret: process.env.KAKAO_CLIENT_SECRET!,
            redirect_uri: redirectUri,
            code
          }),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded'
            }
          }
        )
        return kakaoResponse.data.access_token

      case 'naver':
        const naverResponse = await axios.post(
          'https://nid.naver.com/oauth2.0/token',
          new URLSearchParams({
            grant_type: 'authorization_code',
            client_id: process.env.NAVER_CLIENT_ID!,
            client_secret: process.env.NAVER_CLIENT_SECRET!,
            redirect_uri: redirectUri,
            code
          }),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded'
            }
          }
        )
        return naverResponse.data.access_token

      default:
        throw new Error(`지원하지 않는 OAuth 제공자입니다: ${provider}`)
    }
  } catch (error) {
    console.error(`${provider} 토큰 교환 실패:`, error)
    throw new Error(`${provider} 인증에 실패했습니다`)
  }
}

// 사용자 정보 가져오기
export const getOAuthUserInfo = async (
  provider: OAuthProvider,
  accessToken: string
): Promise<OAuthUserInfo> => {
  try {
    switch (provider) {
      case 'google':
        const googleResponse = await axios.get(
          'https://www.googleapis.com/oauth2/v2/userinfo',
          {
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        )
        return {
          id: googleResponse.data.id,
          email: googleResponse.data.email,
          name: googleResponse.data.name,
          profileImgUrl: googleResponse.data.picture
        }

      case 'kakao':
        const kakaoResponse = await axios.get(
          'https://kapi.kakao.com/v2/user/me',
          {
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        )
        return {
          id: kakaoResponse.data.id.toString(),
          email: kakaoResponse.data.kakao_account?.email,
          name: kakaoResponse.data.kakao_account?.profile?.nickname || '사용자',
          profileImgUrl: kakaoResponse.data.kakao_account?.profile?.profile_image_url
        }

      case 'naver':
        const naverResponse = await axios.get(
          'https://openapi.naver.com/v1/nid/me',
          {
            headers: {
              Authorization: `Bearer ${accessToken}`
            }
          }
        )
        
        console.warn('네이버 사용자 정보 응답:', naverResponse.data);
        
        // 네이버에서 이메일 정보가 없는 경우 더 자세한 로그
        if (!naverResponse.data.response.email) {
          console.warn('네이버 OAuth: 이메일 정보 없음', {
            id: naverResponse.data.response.id,
            name: naverResponse.data.response.name,
            available_fields: Object.keys(naverResponse.data.response)
          });
        }
        
        return {
          id: naverResponse.data.response.id,
          email: naverResponse.data.response.email,
          name: naverResponse.data.response.name || naverResponse.data.response.nickname || '사용자',
          profileImgUrl: naverResponse.data.response.profile_image
        }

      default:
        throw new Error(`지원하지 않는 OAuth 제공자입니다: ${provider}`)
    }
  } catch (error) {
    console.error(`${provider} 사용자 정보 가져오기 실패:`, error)
    throw new Error(`${provider} 사용자 정보를 가져올 수 없습니다`)
  }
}

// State 생성 (CSRF 방지)
export const generateState = (): string => {
  return uuidv4()
}