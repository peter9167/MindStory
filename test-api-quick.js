// 빠른 API 테스트 (인증 없이 가능한 것들만)

async function quickTest() {
  const BASE_URL = 'http://localhost:3000';
  
  console.log('🧪 진로성격 API 빠른 테스트 시작\n');

  // 1. Holland Code 마스터 데이터 조회 (인증 불필요)
  console.log('1️⃣ Holland Code 마스터 데이터 조회');
  try {
    const response = await fetch(`${BASE_URL}/api/career-personality/holland-codes`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ 성공:', data.length, '개의 Holland Code 조회됨');
      console.log('📄 첫 번째 코드:', data[0]?.code, '-', data[0]?.nameKr);
    } else {
      console.log('❌ 실패:', response.status, data);
    }
  } catch (error) {
    console.log('❌ 오류:', error.message);
  }

  console.log('');

  // 2. 진로성격 질문 조회 (인증 불필요)
  console.log('2️⃣ 진로성격 질문 조회');
  try {
    const response = await fetch(`${BASE_URL}/api/career-personality/questions`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ 성공:', data.total, '개의 질문 조회됨');
      console.log('📊 타입별:', data.byType);
      console.log('📊 Holland 코드별:', data.byHollandCode);
      console.log('📄 첫 번째 질문:', data.questions[0]?.questionText?.substring(0, 30) + '...');
    } else {
      console.log('❌ 실패:', response.status, data);
    }
  } catch (error) {
    console.log('❌ 오류:', error.message);
  }

  console.log('');

  // 3. 필터링된 질문 조회 테스트
  console.log('3️⃣ 필터링된 질문 조회 (R타입, 성격 질문만)');
  try {
    const response = await fetch(`${BASE_URL}/api/career-personality/questions?hollandCode=R&type=personality`);
    const data = await response.json();
    
    if (response.ok) {
      console.log('✅ 성공:', data.total, '개의 R타입 성격 질문 조회됨');
      data.questions.slice(0, 2).forEach((q, i) => {
        console.log(`📄 질문 ${i+1}: ${q.questionText}`);
      });
    } else {
      console.log('❌ 실패:', response.status, data);
    }
  } catch (error) {
    console.log('❌ 오류:', error.message);
  }

  console.log('\n🎉 빠른 테스트 완료!');
  console.log('\n💡 인증이 필요한 API 테스트를 위해서는:');
  console.log('1. 로그인을 통해 JWT 토큰을 받아야 합니다');
  console.log('2. Authorization 헤더에 Bearer 토큰을 포함해야 합니다');
}

// 서버 실행 확인
async function checkServer() {
  try {
    const response = await fetch('http://localhost:3000/api/career-personality/holland-codes');
    return response.status !== 500; // 500 에러가 아니면 서버는 실행 중
  } catch {
    return false;
  }
}

async function main() {
  console.log('🔍 서버 상태 확인 중...');
  const serverOk = await checkServer();
  
  if (!serverOk) {
    console.log('❌ 서버가 실행되지 않았거나 응답하지 않습니다.');
    console.log('💡 npm run dev로 서버를 시작해주세요.');
    return;
  }

  console.log('✅ 서버가 실행 중입니다.\n');
  await quickTest();
}

main().catch(console.error);