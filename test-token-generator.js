// JWT 토큰 생성 테스트 스크립트
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: '.env.local' });

// 테스트용 Camp 유저 토큰 생성
const testUserId = 'ab9f9ec2-000d-4b82-a6ec-495172d86725';
const testUserData = {
  userId: testUserId,
  email: 'test.camp@example.com',
  userType: 'camp'
};

console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'EXISTS' : 'NOT_FOUND');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? 'EXISTS' : 'NOT_FOUND');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET not found in environment variables');
  process.exit(1);
}

try {
  const token = jwt.sign(testUserData, process.env.JWT_SECRET, { expiresIn: '1h' });
  console.log('\n=== Generated Test Token ===');
  console.log(token);
  console.log('\n=== Token Payload ===');
  console.log(JSON.stringify(testUserData, null, 2));
  console.log('\n=== Curl Command Example ===');
  console.log(`curl -X POST http://localhost:3000/api/career-personality/camp/riasec-scores \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${token}" \\
  -d '{
    "personality": {"R": 12, "I": 15, "A": 8, "S": 20, "E": 18, "C": 10},
    "ability": {"R": 14, "I": 17, "A": 9, "S": 19, "E": 16, "C": 12}
  }'`);
} catch (error) {
  console.error('Token generation failed:', error.message);
}