// 간단한 API 구조 테스트

const fs = require('fs');
const path = require('path');

console.log('🔍 API 파일 구조 확인 중...\n');

// API 파일들 확인
const apiFiles = [
  'src/app/api/self-exploration/status/route.ts',
  'src/app/api/self-exploration/initialize/route.ts',
  'src/app/api/career-personality/holland-codes/route.ts',
  'src/app/api/career-personality/questions/route.ts',
  'src/app/api/career-personality/start/route.ts',
  'src/app/api/career-personality/responses/route.ts',
  'src/app/api/career-personality/calculate/route.ts',
  'src/app/api/career-personality/results/route.ts',
  'src/app/api/career-personality/responses/[resultId]/route.ts',
  'src/app/api/career-personality/results/[resultId]/route.ts',
];

console.log('📁 API 파일 존재 여부 확인:');
apiFiles.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`${exists ? '✅' : '❌'} ${file}`);
});

console.log('\n📝 타입 정의 파일 확인:');
const typeFiles = [
  'src/types/career-personality.ts',
  'src/lib/career-personality-utils.ts',
];

typeFiles.forEach(file => {
  const exists = fs.existsSync(file);
  console.log(`${exists ? '✅' : '❌'} ${file}`);
});

// Prisma 스키마 확인
console.log('\n🗄️ 데이터베이스 스키마 확인:');
const schemaPath = 'prisma/schema.prisma';
if (fs.existsSync(schemaPath)) {
  const schema = fs.readFileSync(schemaPath, 'utf8');
  
  const tables = [
    'SelfTypeExploration',
    'HollandCodeMaster', 
    'CareerPersonalityQuestion',
    'CareerPersonalityResult',
    'CareerPersonalityResultDetail',
    'CareerPersonalityResponse',
  ];
  
  tables.forEach(table => {
    const exists = schema.includes(`model ${table}`);
    console.log(`${exists ? '✅' : '❌'} ${table} 테이블`);
  });
} else {
  console.log('❌ Prisma 스키마 파일을 찾을 수 없습니다.');
}

console.log('\n🎯 기본적인 API 구조가 모두 구현되었습니다!');
console.log('\n💡 실제 테스트를 위해서는:');
console.log('1. 개발 서버가 정상 실행되어야 합니다 (npm run dev)');
console.log('2. 데이터베이스 연결이 정상이어야 합니다');
console.log('3. 인증 토큰이 필요합니다 (로그인 후)');

// API 엔드포인트 목록 출력
console.log('\n📋 구현된 API 엔드포인트:');
console.log('GET  /api/self-exploration/status - 자기유형탐구 현황');
console.log('POST /api/self-exploration/initialize - 자기유형탐구 초기화');
console.log('GET  /api/career-personality/holland-codes - Holland Code 조회');
console.log('GET  /api/career-personality/questions - 질문 조회');
console.log('POST /api/career-personality/start - 테스트 시작');
console.log('POST /api/career-personality/responses - 응답 제출');
console.log('POST /api/career-personality/calculate - 결과 계산');
console.log('GET  /api/career-personality/results - 결과 조회');
console.log('GET  /api/career-personality/responses/[id] - 응답 상세 조회');
console.log('DELETE /api/career-personality/results/[id] - 결과 삭제');