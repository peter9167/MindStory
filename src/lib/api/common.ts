// 시간관리 API 공통 유틸리티

const BASE_URL = '/api/time-management';

// API 요청 헬퍼 (쿠키 기반 인증 사용)
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const fullUrl = `${BASE_URL}${endpoint}`;
  const requestOptions = {
    ...options,
    credentials: 'include' as RequestCredentials, // 쿠키 기반 인증 사용
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  console.log('API 요청 시작:', {
    url: fullUrl,
    method: options.method || 'GET',
    headers: requestOptions.headers,
    body: options.body
  });

  let response: Response;

  try {
    response = await fetch(fullUrl, requestOptions);
    console.log('API 응답 수신:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      url: response.url,
      headers: Object.fromEntries(response.headers.entries())
    });
  } catch (networkError) {
    console.error('네트워크 오류:', {
      error: networkError,
      message: networkError instanceof Error ? networkError.message : 'Unknown error',
      stack: networkError instanceof Error ? networkError.stack : undefined
    });
    throw new Error('서버에 연결할 수 없습니다. 네트워크 연결을 확인해주세요.');
  }

  if (!response.ok) {
    let errorData = {};
    let responseText = '';

    try {
      // 응답 텍스트를 먼저 가져오기
      responseText = await response.text();
      console.log('Raw response text:', responseText);

      // JSON 파싱 시도
      if (responseText) {
        // HTML 응답인지 확인
        if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html')) {
          console.error('HTML 응답을 받았습니다:', responseText.substring(0, 200));
          errorData = { message: '서버에서 HTML 응답을 반환했습니다. API 경로를 확인해주세요.' };
        } else {
          try {
            errorData = JSON.parse(responseText);
          } catch (jsonError) {
            console.error('JSON 파싱 실패:', jsonError);
            errorData = { message: '서버 응답을 파싱할 수 없습니다.', rawResponse: responseText.substring(0, 200) };
          }
        }
      }
    } catch (parseError) {
      console.error('JSON 파싱 실패:', parseError);
      console.error('Raw response:', responseText);
      errorData = { message: '서버 응답을 파싱할 수 없습니다.' };
    }

    console.error('API 에러 상세:', {
      status: response.status,
      statusText: response.statusText,
      url: response.url,
      method: options?.method || 'GET',
      requestBody: options?.body || 'No body',
      responseText,
      errorData,
      headers: Object.fromEntries(response.headers.entries())
    });

    console.error('Full error context:', {
      requestUrl: fullUrl,
      requestOptions
    });

    // 상태코드별 구체적인 에러 메시지
    let errorMessage = (errorData as any)?.message || `HTTP error! status: ${response.status} ${response.statusText}`;

    if (response.status === 0) {
      errorMessage = '네트워크 연결을 확인해주세요.';
    } else if (response.status === 401) {
      errorMessage = '인증이 필요합니다. 로그인해주세요.';
    } else if (response.status === 403) {
      errorMessage = '접근 권한이 없습니다.';
    } else if (response.status === 404) {
      errorMessage = '요청한 리소스를 찾을 수 없습니다.';
    } else if (response.status === 500) {
      errorMessage = '서버 내부 오류가 발생했습니다.';
    } else if (!responseText) {
      errorMessage = '서버로부터 응답을 받지 못했습니다.';
    }

    throw new Error(errorMessage);
  }

  return response.json();
}