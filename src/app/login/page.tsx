'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export const dynamic = 'force-dynamic';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Brain, Chrome, MessageCircle, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Client-side에서만 URL 파라미터 확인
  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setError(params.get('error'));
    }
  }, []);
  
  const errorMessages = {
    missing_parameters: '로그인 과정에서 필요한 정보가 누락되었습니다.',
    invalid_provider: '지원하지 않는 로그인 방식입니다.',
    invalid_state: '보안 검증에 실패했습니다. 다시 시도해주세요.',
    no_email: '이메일 정보를 가져올 수 없습니다. OAuth 제공자에서 이메일 권한을 확인해주세요.',
    auth_failed: '로그인에 실패했습니다. 잠시 후 다시 시도해주세요.'
  };

  const handleOAuthLogin = async (provider: 'google' | 'kakao' | 'naver') => {
    try {
      setIsLoading(true);
      setLoadingProvider(provider);

      const response = await fetch(`/api/auth/oauth/${provider}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('로그인 요청에 실패했습니다');
      }

      const data = await response.json();
      
      if (data.redirectUrl) {
        // OAuth 제공자 페이지로 리다이렉트
        window.location.href = data.redirectUrl;
      } else {
        throw new Error('리다이렉트 URL을 받지 못했습니다');
      }
    } catch (error) {
      console.error(`${provider} 로그인 실패:`, error);
      alert(`${provider} 로그인에 실패했습니다. 다시 시도해주세요.`);
    } finally {
      setIsLoading(false);
      setLoadingProvider(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* 로고 및 헤더 */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
              <Brain className="h-7 w-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">MindStory</span>
          </Link>
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">로그인</h1>
          <p className="text-gray-600">AI 교육 플랫폼에 오신 것을 환영합니다</p>
        </div>

        {/* 에러 메시지 */}
        {error && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {errorMessages[error as keyof typeof errorMessages] || '알 수 없는 오류가 발생했습니다.'}
              {error === 'no_email' && (
                <div className="mt-2 text-sm">
                  <p className="font-medium">네이버 로그인 시 이메일 권한 문제일 수 있습니다:</p>
                  <ul className="mt-1 ml-4 list-disc text-xs">
                    <li>네이버 개발자센터에서 이메일 필드 사용 승인 확인</li>
                    <li>애플리케이션 설정에서 이메일 수집 항목 활성화</li>
                    <li>사용자 동의 시 이메일 제공에 체크</li>
                  </ul>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* 로그인 카드 */}
        <Card className="shadow-lg border-0">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl text-center">소셜 계정으로 로그인</CardTitle>
            <CardDescription className="text-center">
              간편하고 안전한 소셜 로그인을 이용해보세요
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Google 로그인 */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full h-12 text-sm font-medium border-gray-300 hover:border-gray-400 hover:bg-gray-50"
              onClick={() => handleOAuthLogin('google')}
              disabled={isLoading}
            >
              {loadingProvider === 'google' ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                  <span>연결 중...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <Chrome className="h-5 w-5 text-red-500" />
                  <span>Google로 계속하기</span>
                </div>
              )}
            </Button>

            {/* Kakao 로그인 */}
            <Button
              type="button"
              size="lg"
              className="w-full h-12 text-sm font-medium bg-yellow-400 hover:bg-yellow-500 text-yellow-900 border-0"
              onClick={() => handleOAuthLogin('kakao')}
              disabled={isLoading}
            >
              {loadingProvider === 'kakao' ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-yellow-900 border-t-transparent rounded-full animate-spin" />
                  <span>연결 중...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <MessageCircle className="h-5 w-5" />
                  <span>카카오로 계속하기</span>
                </div>
              )}
            </Button>

            {/* Naver 로그인 - 임시 비활성화 */}
            {/* <Button
              type="button"
              size="lg"
              className="w-full h-12 text-sm font-medium bg-green-500 hover:bg-green-600 text-white border-0"
              onClick={() => handleOAuthLogin('naver')}
              disabled={isLoading}
            >
              {loadingProvider === 'naver' ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>연결 중...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <div className="w-5 h-5 bg-white rounded-sm flex items-center justify-center">
                    <span className="text-green-500 font-bold text-xs">N</span>
                  </div>
                  <span>네이버로 계속하기</span>
                </div>
              )}
            </Button> */}

            {/* 구분선 */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-500">또는</span>
              </div>
            </div>

            {/* 홈으로 돌아가기 */}
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="w-full h-12 text-sm font-medium"
              onClick={() => router.push('/')}
              disabled={isLoading}
            >
              홈으로 돌아가기
            </Button>
          </CardContent>
        </Card>

        {/* 하단 안내 */}
        <div className="mt-8 text-center text-sm text-gray-600">
          <p>
            로그인하면{' '}
            <Link href="/terms" className="text-blue-600 hover:text-blue-700 underline">
              이용약관
            </Link>
            {' '}및{' '}
            <Link href="/privacy" className="text-blue-600 hover:text-blue-700 underline">
              개인정보처리방침
            </Link>
            에 동의하게 됩니다.
          </p>
        </div>
      </div>
    </div>
  );
}