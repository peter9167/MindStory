// 질문 API 디버깅 스크립트

const { PrismaClient } = require('./generated/prisma');

async function debugQuestions() {
  console.log('🔍 진로성격 질문 API 디버깅 시작\n');

  // Prisma 클라이언트 직접 테스트
  console.log('1️⃣ Prisma 클라이언트 연결 테스트');
  let prisma;
  try {
    prisma = new PrismaClient();
    await prisma.$connect();
    console.log('✅ Prisma 클라이언트 연결 성공');
  } catch (error) {
    console.log('❌ Prisma 클라이언트 연결 실패:', error.message);
    return;
  }

  // 테이블 존재 확인
  console.log('\n2️⃣ 테이블 존재 확인');
  try {
    const questionCount = await prisma.careerPersonalityQuestion.count();
    console.log('✅ careerPersonalityQuestion 테이블 존재, 질문 개수:', questionCount);
    
    if (questionCount === 0) {
      console.log('ℹ️ 질문이 없습니다. 샘플 질문을 생성해야 합니다.');
    } else {
      // 몇 개 질문 조회해보기
      const sampleQuestions = await prisma.careerPersonalityQuestion.findMany({
        take: 3,
        select: {
          id: true,
          questionText: true,
          questionType: true,
          hollandCode: true,
        }
      });
      
      console.log('📄 샘플 질문들:');
      sampleQuestions.forEach((q, i) => {
        console.log(`  ${i+1}. [${q.hollandCode}-${q.questionType}] ${q.questionText.substring(0, 30)}...`);
      });
    }
  } catch (error) {
    console.log('❌ 테이블 조회 실패:', error.message);
  }

  // 질문 타입별 개수 확인
  console.log('\n3️⃣ 질문 타입별 개수 확인');
  try {
    const personalityCount = await prisma.careerPersonalityQuestion.count({
      where: { questionType: 'personality' }
    });
    const abilityCount = await prisma.careerPersonalityQuestion.count({
      where: { questionType: 'ability' }
    });
    
    console.log(`📊 성격 질문: ${personalityCount}개`);
    console.log(`📊 능력 질문: ${abilityCount}개`);
  } catch (error) {
    console.log('❌ 타입별 개수 조회 실패:', error.message);
  }

  // Holland Code별 개수 확인
  console.log('\n4️⃣ Holland Code별 개수 확인');
  try {
    const codes = ['R', 'I', 'A', 'S', 'E', 'C'];
    for (const code of codes) {
      const count = await prisma.careerPersonalityQuestion.count({
        where: { hollandCode: code }
      });
      console.log(`📊 ${code}형: ${count}개`);
    }
  } catch (error) {
    console.log('❌ Holland Code별 개수 조회 실패:', error.message);
  }

  // 활성 질문만 조회
  console.log('\n5️⃣ 활성 질문 개수 확인');
  try {
    const activeCount = await prisma.careerPersonalityQuestion.count({
      where: { isActive: true }
    });
    const inactiveCount = await prisma.careerPersonalityQuestion.count({
      where: { isActive: false }
    });
    
    console.log(`📊 활성 질문: ${activeCount}개`);
    console.log(`📊 비활성 질문: ${inactiveCount}개`);
  } catch (error) {
    console.log('❌ 활성 상태별 개수 조회 실패:', error.message);
  }

  await prisma.$disconnect();
  console.log('\n🎉 디버깅 완료!');
}

debugQuestions().catch(console.error);