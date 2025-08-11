// 새로운 구조로 RIASEC 문제 재생성 스크립트
// 각 유형별 성격 8문항 + 능력 8문항 = 16문항 (총 96문항)
// 각 문항 12.5점씩 100점 만점

const { PrismaClient } = require('../generated/prisma');

const prisma = new PrismaClient();

const newQuestions = [
  // R (현실형) - 성격 8문항
  { questionText: "기계나 도구를 다루는 일을 좋아한다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "손으로 만드는 작업을 선호한다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "실용적이고 현실적인 일에 관심이 많다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "야외에서 하는 활동을 즐긴다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "체계적이고 규칙적인 작업을 좋아한다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "구체적이고 명확한 결과물이 나오는 일을 선호한다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "전통적이고 안정적인 방식을 따르는 편이다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  { questionText: "신체적 활동이 포함된 일을 좋아한다", questionType: "personality", hollandCode: "R", correctScore: 12.5 },
  
  // R (현실형) - 능력 8문항
  { questionText: "기계나 장비를 능숙하게 다룰 수 있다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "손재주가 있어서 만들기 작업을 잘한다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "기술적인 문제를 해결하는 능력이 있다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "체력이 필요한 일을 잘 해낼 수 있다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "정확하고 세밀한 작업을 잘한다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "공간 감각이 뛰어나다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "실용적인 해결방법을 잘 찾아낸다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },
  { questionText: "안전 규칙을 잘 지키며 일할 수 있다", questionType: "ability", hollandCode: "R", correctScore: 12.5 },

  // I (탐구형) - 성격 8문항
  { questionText: "새로운 지식을 탐구하는 것을 좋아한다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "복잡한 문제를 분석하는 것을 즐긴다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "과학적이고 논리적인 접근을 선호한다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "독립적으로 연구하는 것을 좋아한다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "지적 호기심이 많은 편이다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "이론적이고 추상적인 개념에 관심이 많다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "체계적이고 신중하게 판단하는 편이다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },
  { questionText: "의문점이 생기면 끝까지 파고드는 성격이다", questionType: "personality", hollandCode: "I", correctScore: 12.5 },

  // I (탐구형) - 능력 8문항
  { questionText: "과학이나 수학 문제를 잘 해결할 수 있다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "논리적으로 사고하고 추론하는 능력이 뛰어나다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "연구 자료를 수집하고 분석하는 능력이 있다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "실험을 설계하고 수행할 수 있다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "복잡한 개념을 이해하고 설명할 수 있다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "비판적으로 사고하고 평가하는 능력이 있다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "관찰력이 뛰어나고 패턴을 잘 파악한다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },
  { questionText: "전문적인 지식을 습득하는 능력이 있다", questionType: "ability", hollandCode: "I", correctScore: 12.5 },

  // A (예술형) - 성격 8문항
  { questionText: "창의적인 활동을 즐긴다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "예술적 표현에 관심이 많다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "자유로운 분위기에서 일하는 것을 좋아한다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "감정을 솔직하게 표현하는 편이다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "독창적이고 개성적인 것을 추구한다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "미적 감각이 중요하다고 생각한다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "상상력을 발휘하는 것을 즐긴다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },
  { questionText: "새로운 아이디어를 내는 것을 좋아한다", questionType: "personality", hollandCode: "A", correctScore: 12.5 },

  // A (예술형) - 능력 8문항
  { questionText: "창작 활동을 잘할 수 있다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "예술적 감각이 뛰어나다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "색채나 디자인 감각이 좋다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "음악이나 리듬감이 있다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "글쓰기나 문학적 표현 능력이 있다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "연기나 표현 능력이 뛰어나다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "혁신적인 아이디어를 잘 낸다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },
  { questionText: "심미적 가치를 판단하는 능력이 있다", questionType: "ability", hollandCode: "A", correctScore: 12.5 },

  // S (사회형) - 성격 8문항
  { questionText: "다른 사람들과 함께 일하는 것을 좋아한다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "타인을 돕는 일에 관심이 많다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "친화적이고 협력적인 성격이다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "사회적 문제에 관심이 많다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "봉사활동이나 자원봉사를 좋아한다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "다른 사람의 감정을 잘 이해하는 편이다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "교육이나 상담에 관심이 있다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },
  { questionText: "팀워크를 중요하게 생각한다", questionType: "personality", hollandCode: "S", correctScore: 12.5 },

  // S (사회형) - 능력 8문항
  { questionText: "사람들과 원활하게 소통할 수 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "타인의 고민을 잘 들어주고 조언할 수 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "갈등 상황을 중재하는 능력이 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "가르치는 일을 잘할 수 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "상대방의 입장에서 생각할 수 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "팀을 조직하고 협력을 이끌어낼 수 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "사회복지나 상담 업무를 잘할 수 있다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },
  { questionText: "공감 능력이 뛰어나다", questionType: "ability", hollandCode: "S", correctScore: 12.5 },

  // E (진취형) - 성격 8문항
  { questionText: "리더 역할을 맡는 것을 좋아한다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "경쟁적이고 도전적인 상황을 즐긴다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "목표 지향적이고 성취욕이 강하다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "사업이나 기업 활동에 관심이 많다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "영향력을 발휘하는 것을 좋아한다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "위험을 감수하고 도전하는 편이다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "외향적이고 사교적인 성격이다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },
  { questionText: "권위나 지위에 관심이 있다", questionType: "personality", hollandCode: "E", correctScore: 12.5 },

  // E (진취형) - 능력 8문항
  { questionText: "다른 사람을 설득하는 능력이 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "리더십을 발휘할 수 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "사업 계획을 세우고 추진할 수 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "협상이나 거래를 잘할 수 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "조직을 관리하고 운영하는 능력이 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "마케팅이나 홍보를 잘할 수 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "빠른 의사결정을 내릴 수 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },
  { questionText: "경제적 감각과 판단력이 있다", questionType: "ability", hollandCode: "E", correctScore: 12.5 },

  // C (관습형) - 성격 8문항
  { questionText: "체계적이고 조직적인 일을 좋아한다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "정해진 규칙과 절차를 따르는 것을 선호한다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "안정적이고 예측 가능한 환경을 좋아한다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "세부사항에 주의를 기울이는 편이다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "신중하고 보수적인 성향이다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "질서와 규율을 중요하게 생각한다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "계획을 세우고 체계적으로 실행하는 것을 좋아한다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },
  { questionText: "전통적이고 관습적인 방식을 선호한다", questionType: "personality", hollandCode: "C", correctScore: 12.5 },

  // C (관습형) - 능력 8문항
  { questionText: "데이터나 숫자를 정확하게 다룰 수 있다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "세부적이고 정밀한 작업을 잘한다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "사무 업무를 효율적으로 처리할 수 있다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "회계나 재정 관리를 잘할 수 있다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "컴퓨터나 사무기기를 잘 다룰 수 있다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "문서 작성이나 기록 관리를 잘한다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "일정 관리와 시간 계획을 잘 세운다", questionType: "ability", hollandCode: "C", correctScore: 12.5 },
  { questionText: "반복적인 업무를 정확하게 수행할 수 있다", questionType: "ability", hollandCode: "C", correctScore: 12.5 }
];

async function resetQuestionsWithNewStructure() {
  try {
    console.log('🚀 새로운 구조로 문제 재생성 시작...');
    
    // 기존 문제 삭제
    console.log('🗑️  기존 문제 삭제 중...');
    await prisma.careerPersonalityResponse.deleteMany({});
    await prisma.careerPersonalityQuestion.deleteMany({});
    
    // 새로운 문제 삽입
    console.log('📝 새로운 문제 삽입 중...');
    const result = await prisma.careerPersonalityQuestion.createMany({
      data: newQuestions,
    });
    
    console.log(`✅ ${result.count}개의 새로운 문제가 성공적으로 추가되었습니다!`);
    
    // 유형별 문제 수 확인
    console.log('\n📊 유형별 문제 분포:');
    for (const code of ['R', 'I', 'A', 'S', 'E', 'C']) {
      const personalityCount = await prisma.careerPersonalityQuestion.count({
        where: { hollandCode: code, questionType: 'personality' }
      });
      const abilityCount = await prisma.careerPersonalityQuestion.count({
        where: { hollandCode: code, questionType: 'ability' }
      });
      console.log(`   ${code}형: 성격 ${personalityCount}개, 능력 ${abilityCount}개, 총 ${personalityCount + abilityCount}개`);
    }
    
    const totalQuestions = await prisma.careerPersonalityQuestion.count();
    console.log(`\n🎯 전체 문제 수: ${totalQuestions}개`);
    console.log(`💯 각 문항 점수: 12.5점 (100점 만점)`);
    
  } catch (error) {
    console.error('❌ 문제 재생성 실패:', error);
  } finally {
    await prisma.$disconnect();
  }
}

resetQuestionsWithNewStructure();