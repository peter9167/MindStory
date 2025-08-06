// 진로성격 API 테스트 스크립트

const BASE_URL = 'http://localhost:3000';

// 테스트용 사용자 토큰 (실제로는 로그인 후 받아야 함)
const TEST_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test'; // 실제 토큰으로 교체 필요

async function makeRequest(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  if (TEST_TOKEN && !config.headers['Authorization']) {
    config.headers['Authorization'] = `Bearer ${TEST_TOKEN}`;
  }

  console.log(`🚀 ${config.method || 'GET'} ${endpoint}`);
  
  try {
    const response = await fetch(url, config);
    const data = await response.text();
    
    let jsonData;
    try {
      jsonData = JSON.parse(data);
    } catch {
      jsonData = data;
    }

    console.log(`✅ Status: ${response.status}`);
    console.log(`📄 Response:`, jsonData);
    console.log('---');
    
    return { status: response.status, data: jsonData, ok: response.ok };
  } catch (error) {
    console.error(`❌ Error:`, error.message);
    console.log('---');
    return { error: error.message };
  }
}

async function testCareerPersonalityAPI() {
  console.log('🧪 진로성격 API 테스트 시작\n');

  // 1. Holland Code 마스터 데이터 조회 (인증 불필요)
  console.log('1️⃣ Holland Code 마스터 데이터 조회');
  const hollandCodes = await makeRequest('/api/career-personality/holland-codes');

  // 2. 진로성격 질문 조회 (인증 불필요)
  console.log('2️⃣ 진로성격 질문 조회');
  const questions = await makeRequest('/api/career-personality/questions');

  // 3. 자기유형탐구 초기화 (인증 필요)
  console.log('3️⃣ 자기유형탐구 초기화');
  const initExploration = await makeRequest('/api/self-exploration/initialize', {
    method: 'POST',
  });

  // 4. 진로성격 테스트 시작 (인증 필요)
  console.log('4️⃣ 진로성격 테스트 시작');
  const startTest = await makeRequest('/api/career-personality/start', {
    method: 'POST',
  });

  // 5. 진로성격 응답 제출 (인증 필요) - 샘플 데이터
  if (startTest.ok && startTest.data.id) {
    console.log('5️⃣ 진로성격 응답 제출 (샘플)');
    const sampleResponses = {
      resultId: parseInt(startTest.data.id),
      responses: [
        { questionId: 1, userResponse: true },
        { questionId: 2, userResponse: false },
        { questionId: 3, userResponse: true },
      ]
    };

    const submitResponses = await makeRequest('/api/career-personality/responses', {
      method: 'POST',
      body: JSON.stringify(sampleResponses),
    });

    // 6. 응답 조회
    if (submitResponses.ok) {
      console.log('6️⃣ 응답 조회');
      const getResponses = await makeRequest(`/api/career-personality/responses/${sampleResponses.resultId}`);
    }
  }

  // 7. 자기유형탐구 현황 조회 (인증 필요)
  console.log('7️⃣ 자기유형탐구 현황 조회');
  const explorationStatus = await makeRequest('/api/self-exploration/status');

  // 8. 진로성격 결과 조회 (인증 필요)
  console.log('8️⃣ 진로성격 결과 조회');
  const results = await makeRequest('/api/career-personality/results');

  console.log('🎉 테스트 완료!\n');
  
  // 테스트 결과 요약
  console.log('📊 테스트 결과 요약:');
  console.log(`Holland Code 조회: ${hollandCodes.ok ? '✅' : '❌'}`);
  console.log(`질문 조회: ${questions.ok ? '✅' : '❌'}`);
  console.log(`탐구 초기화: ${initExploration.ok ? '✅' : '❌'}`);
  console.log(`테스트 시작: ${startTest.ok ? '✅' : '❌'}`);
  console.log(`현황 조회: ${explorationStatus.ok ? '✅' : '❌'}`);
  console.log(`결과 조회: ${results.ok ? '✅' : '❌'}`);
}

// 개발 서버가 실행 중인지 확인
async function checkServer() {
  try {
    const response = await fetch(`${BASE_URL}/api/career-personality/holland-codes`);
    return response.ok;
  } catch {
    return false;
  }
}

// 메인 실행
async function main() {
  console.log('🔍 개발 서버 확인 중...');
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ 개발 서버가 실행되지 않았습니다.');
    console.log('💡 다음 명령어로 서버를 시작하세요: npm run dev');
    return;
  }

  console.log('✅ 개발 서버가 실행 중입니다.\n');
  await testCareerPersonalityAPI();
}

main().catch(console.error);