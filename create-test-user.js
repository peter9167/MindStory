// 테스트 Camp 유저 생성 스크립트
const { PrismaClient } = require('./generated/prisma');
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();

async function createTestUser() {
  const testUserEmail = 'test.camp@example.com';

  try {
    console.log('Creating test camp user...');
    
    // 기존 유저 확인 (email로)
    const existingUser = await prisma.user.findUnique({
      where: { email: testUserEmail }
    });

    if (existingUser) {
      console.log('Test user already exists:', existingUser);
      console.log('User ID for token:', existingUser.id);
      return existingUser.id;
    }

    // 새 유저 생성 (UUID 자동 생성)
    const newUser = await prisma.user.create({
      data: {
        email: testUserEmail,
        name: 'Test Camp User',
        userType: 'camp',
        oauthProvider: 'google',  // 필수 필드
        oauthId: 'test-oauth-id-123'  // 필수 필드
      }
    });

    console.log('Test user created successfully:', {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      userType: newUser.userType
    });
    
    return newUser.id;

  } catch (error) {
    console.error('Error creating test user:', error.message);
    
    if (error.code === 'P2002') {
      console.log('User might already exist with email conflict');
    }
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser().then((userId) => {
  if (userId) {
    console.log('\n=== Use this User ID for JWT token generation ===');
    console.log('User ID:', userId);
  }
}).catch(console.error);