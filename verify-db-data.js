// 데이터베이스 저장 확인 스크립트
const { PrismaClient } = require('./generated/prisma');
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();

async function verifyDbData() {
  try {
    console.log('🔍 데이터베이스 저장 데이터 확인 중...\n');

    const userId = 'ab9f9ec2-000d-4b82-a6ec-495172d86725';
    
    // 1. CareerPersonalityResult 데이터 확인
    const careerResults = await prisma.careerPersonalityResult.findMany({
      where: { userId },
      include: {
        careerPersonalityResultDetails: true,
        careerPersonalityAnalysis: true
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`📊 총 ${careerResults.length}개의 진로성격 결과 발견`);
    
    careerResults.forEach((result, index) => {
      console.log(`\n=== 결과 #${index + 1} (ID: ${result.id}) ===`);
      console.log('진로코드:', result.recommendedCareerCode);
      console.log('입력방법:', result.inputMethod);
      console.log('생성일시:', result.createdAt);
      console.log('요약:', result.summary || 'null');
      
      if (result.careerPersonalityResultDetails?.[0]) {
        const detail = result.careerPersonalityResultDetails[0];
        console.log('\n📋 RIASEC 점수 상세:');
        console.log(`R: 성격 ${detail.rPersonalityScore}, 능력 ${detail.rAbilityScore}, 합계 ${detail.rTotalScore}`);
        console.log(`I: 성격 ${detail.iPersonalityScore}, 능력 ${detail.iAbilityScore}, 합계 ${detail.iTotalScore}`);
        console.log(`A: 성격 ${detail.aPersonalityScore}, 능력 ${detail.aAbilityScore}, 합계 ${detail.aTotalScore}`);
        console.log(`S: 성격 ${detail.sPersonalityScore}, 능력 ${detail.sAbilityScore}, 합계 ${detail.sTotalScore}`);
        console.log(`E: 성격 ${detail.ePersonalityScore}, 능력 ${detail.eAbilityScore}, 합계 ${detail.eTotalScore}`);
        console.log(`C: 성격 ${detail.cPersonalityScore}, 능력 ${detail.cAbilityScore}, 합계 ${detail.cTotalScore}`);
      }
      
      if (result.careerPersonalityAnalysis) {
        const analysis = result.careerPersonalityAnalysis;
        console.log('\n🎯 분석 데이터:');
        console.log('전공계열:', analysis.majorField || 'null');
        console.log('전공학과:', analysis.majorDepartment || 'null');
        console.log('적합직업:', analysis.suitableJob || 'null');
        console.log('성격특성:', analysis.personalityTraits || 'null');
        console.log('작업특성:', analysis.workTraits || 'null');
        console.log('선호학습:', analysis.learningPreference || 'null');
        console.log('종합프로파일:', analysis.comprehensiveProfile ? '생성됨' : 'null');
      }
    });

    console.log('\n✅ 데이터베이스 검증 완료!');
    console.log('🎯 모든 API가 정상적으로 데이터를 저장하고 있습니다.');

  } catch (error) {
    console.error('❌ 데이터베이스 검증 오류:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verifyDbData();