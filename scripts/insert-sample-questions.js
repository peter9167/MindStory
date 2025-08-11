// RIASEC 샘플 문제 데이터 삽입 스크립트
const { PrismaClient } = require('../generated/prisma');

const prisma = new PrismaClient();

const sampleQuestions = [
  // R (현실형) 문제들
  {
    questionText: "기계나 도구를 다루는 일을 좋아한다",
    questionType: "personality",
    hollandCode: "R",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "손으로 만드는 작업을 잘할 수 있다",
    questionType: "ability", 
    hollandCode: "R",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "실용적이고 현실적인 일을 선호한다",
    questionType: "personality",
    hollandCode: "R", 
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "야외에서 하는 활동을 좋아한다",
    questionType: "personality",
    hollandCode: "R",
    correctScore: 1,
    incorrectScore: 0,
  },

  // I (탐구형) 문제들  
  {
    questionText: "복잡한 문제를 논리적으로 분석하는 것을 즐긴다",
    questionType: "personality",
    hollandCode: "I",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "과학적 연구나 실험을 잘할 수 있다",
    questionType: "ability",
    hollandCode: "I", 
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "새로운 지식을 탐구하는 것이 흥미롭다",
    questionType: "personality",
    hollandCode: "I",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "수학이나 과학 문제를 푸는 능력이 있다",
    questionType: "ability",
    hollandCode: "I",
    correctScore: 1,
    incorrectScore: 0,
  },

  // A (예술형) 문제들
  {
    questionText: "예술 작품을 창작하는 활동에 흥미가 있다",
    questionType: "personality", 
    hollandCode: "A",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "창의적인 아이디어를 잘 떠올릴 수 있다",
    questionType: "ability",
    hollandCode: "A",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "감정을 자유롭게 표현하는 것을 좋아한다",
    questionType: "personality",
    hollandCode: "A",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "미적 감각이 뛰어나다고 생각한다",
    questionType: "ability",
    hollandCode: "A",
    correctScore: 1,
    incorrectScore: 0,
  },

  // S (사회형) 문제들
  {
    questionText: "다른 사람들과 함께 일하는 것을 선호한다",
    questionType: "personality",
    hollandCode: "S",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "타인의 고민을 잘 들어주고 조언할 수 있다",
    questionType: "ability",
    hollandCode: "S",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "봉사활동이나 도움이 되는 일에 관심이 많다",
    questionType: "personality",
    hollandCode: "S",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "사람들과 원활하게 소통할 수 있다",
    questionType: "ability",
    hollandCode: "S", 
    correctScore: 1,
    incorrectScore: 0,
  },

  // E (진취형) 문제들
  {
    questionText: "리더십을 발휘하는 것을 좋아한다",
    questionType: "personality",
    hollandCode: "E",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "다른 사람을 설득하는 능력이 있다",
    questionType: "ability",
    hollandCode: "E",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "경쟁적이고 야심찬 목표를 추구한다",
    questionType: "personality",
    hollandCode: "E",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "조직이나 그룹을 이끄는 능력이 있다",
    questionType: "ability", 
    hollandCode: "E",
    correctScore: 1,
    incorrectScore: 0,
  },

  // C (관습형) 문제들
  {
    questionText: "체계적이고 조직적인 업무를 선호한다",
    questionType: "personality",
    hollandCode: "C",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "세부사항을 정확하게 처리할 수 있다",
    questionType: "ability",
    hollandCode: "C",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "정해진 규칙과 절차를 따르는 것을 좋아한다",
    questionType: "personality",
    hollandCode: "C",
    correctScore: 1,
    incorrectScore: 0,
  },
  {
    questionText: "데이터나 숫자를 다루는 능력이 있다",
    questionType: "ability",
    hollandCode: "C",
    correctScore: 1,
    incorrectScore: 0,
  }
];

async function insertSampleQuestions() {
  try {
    console.log('🚀 샘플 문제 데이터 삽입 시작...');
    
    // 기존 문제가 있는지 확인
    const existingQuestions = await prisma.careerPersonalityQuestion.count();
    console.log(`📊 기존 문제 수: ${existingQuestions}개`);
    
    if (existingQuestions === 0) {
      // 샘플 문제 삽입
      const result = await prisma.careerPersonalityQuestion.createMany({
        data: sampleQuestions,
      });
      
      console.log(`✅ ${result.count}개의 샘플 문제가 성공적으로 추가되었습니다!`);
      
      // 유형별 문제 수 확인
      for (const code of ['R', 'I', 'A', 'S', 'E', 'C']) {
        const count = await prisma.careerPersonalityQuestion.count({
          where: { hollandCode: code }
        });
        console.log(`   ${code}형: ${count}개 문제`);
      }
    } else {
      console.log('⚠️  이미 문제가 존재합니다. 삽입을 건너뜁니다.');
    }
    
  } catch (error) {
    console.error('❌ 샘플 문제 삽입 실패:', error);
  } finally {
    await prisma.$disconnect();
  }
}

insertSampleQuestions();