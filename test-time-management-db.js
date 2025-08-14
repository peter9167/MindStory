// 시간관리 DB 테스트 스크립트

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testTimeManagementDB() {
  try {
    console.log('🚀 시간관리 DB 테스트 시작...\n');

    // 1. 테스트 사용자 생성 (이미 있다면 스킵)
    let testUser;
    try {
      testUser = await prisma.user.create({
        data: {
          email: 'test-time-management@example.com',
          name: '시간관리 테스트 유저',
          oauthProvider: 'google',
          oauthId: 'test-time-management-123',
          userType: 'general',
        }
      });
      console.log('✅ 테스트 사용자 생성:', testUser.name);
    } catch (error) {
      if (error.code === 'P2002') {
        testUser = await prisma.user.findUnique({
          where: { email: 'test-time-management@example.com' }
        });
        console.log('✅ 기존 테스트 사용자 사용:', testUser.name);
      } else {
        throw error;
      }
    }

    // 2. 학습 현황 테스트
    console.log('\n📚 학습 현황 테스트...');
    
    const studySubject = await prisma.studySubject.create({
      data: {
        userId: testUser.id,
        subject: '수학',
        textbook: '개념원리 수학',
        purpose: '수능 준비를 위한 기본 개념 학습',
        priority: 'HIGH',
        weeklyHours: 10,
        period: '2024년 3월 - 2024년 12월',
        rolePerformance: '진행 중',
      }
    });

    console.log('✅ 학습 현황 생성 완료:', studySubject.subject);

    // 3. 주간 일정표 테스트
    console.log('\n📅 주간 일정표 테스트...');
    
    const weeklySchedule = await prisma.weeklySchedule.create({
      data: {
        userId: testUser.id,
        name: '2024년 3월 일정표',
        startDate: new Date('2024-03-01'),
        endDate: new Date('2024-03-31'),
        isActive: true,
      }
    });

    // 시간 슬롯 추가
    await prisma.timeSlot.createMany({
      data: [
        {
          weeklyScheduleId: weeklySchedule.id,
          day: 'MONDAY',
          startTime: '09:00',
          endTime: '10:30',
          activity: '수학 공부',
          category: 'STUDY',
          color: '#3b82f6',
        },
        {
          weeklyScheduleId: weeklySchedule.id,
          day: 'MONDAY',
          startTime: '14:00',
          endTime: '15:30',
          activity: '영어 공부',
          category: 'STUDY',
          color: '#10b981',
        }
      ]
    });

    console.log('✅ 주간 일정표 생성 완료:', weeklySchedule.name);

    // 4. 월간 계획 테스트
    console.log('\n🗓️ 월간 계획 테스트...');
    
    const monthlyPlan = await prisma.monthlyPlan.create({
      data: {
        userId: testUser.id,
        title: '중간고사 준비',
        date: new Date('2024-04-15'),
        description: '수학, 영어, 국어 중간고사 준비',
        backgroundColor: '#fef3c7',
        borderColor: '#f59e0b',
      }
    });

    // 일일 학습 계획 추가
    const dailyStudyPlan = await prisma.dailyStudyPlan.create({
      data: {
        monthlyPlanId: monthlyPlan.id,
        meta: '중간고사 D-7, 집중 학습 필요',
      }
    });

    // 학습 태도 추가
    await prisma.learningAttitude.createMany({
      data: [
        {
          dailyStudyPlanId: dailyStudyPlan.id,
          type: 'PREVIEW',
          isChecked: true,
          startTime: '08:00',
          endTime: '08:30',
        },
        {
          dailyStudyPlanId: dailyStudyPlan.id,
          type: 'REVIEW',
          isChecked: true,
          startTime: '21:00',
          endTime: '21:30',
        }
      ]
    });

    // 과목별 학습 내용 추가
    await prisma.subjectContent.createMany({
      data: [
        {
          dailyStudyPlanId: dailyStudyPlan.id,
          subject: '수학',
          content: '이차함수 복습, 문제 풀이 20문제',
        },
        {
          dailyStudyPlanId: dailyStudyPlan.id,
          subject: '영어',
          content: '단어 암기 50개, 독해 지문 3개',
        }
      ]
    });

    console.log('✅ 월간 계획 생성 완료:', monthlyPlan.title);

    // 5. 주간 계획 행 테스트
    console.log('\n📊 주간 계획 행 테스트...');
    
    const weeklyPlanRow = await prisma.weeklyPlanRow.create({
      data: {
        userId: testUser.id,
        weekLabel: '1주차',
        startDate: new Date('2024-03-04'),
        endDate: new Date('2024-03-10'),
        monday: '수학 문제집 1단원',
        tuesday: '영어 단어 암기',
        wednesday: '국어 문학 작품 분석',
        thursday: '수학 문제집 2단원',
        friday: '영어 독해 연습',
        saturday: '주간 복습',
        sunday: '휴식',
        mondayCompleted: true,
        tuesdayCompleted: false,
      }
    });

    console.log('✅ 주간 계획 행 생성 완료:', weeklyPlanRow.weekLabel);

    // 6. 데이터 조회 테스트
    console.log('\n🔍 데이터 조회 테스트...');
    
    const userWithTimeManagement = await prisma.user.findUnique({
      where: { id: testUser.id },
      include: {
        studySubjects: true,
        weeklySchedules: {
          include: {
            timeSlots: true,
          }
        },
        monthlyPlans: {
          include: {
            dailyStudyPlan: {
              include: {
                learningAttitudes: true,
                subjectContents: true,
              }
            }
          }
        },
        weeklyPlanRows: true,
      }
    });

    console.log('✅ 데이터 조회 완료:');
    console.log(`   - 학습 현황: ${userWithTimeManagement.studySubjects.length}개`);
    console.log(`   - 주간 일정표: ${userWithTimeManagement.weeklySchedules.length}개`);
    console.log(`   - 월간 계획: ${userWithTimeManagement.monthlyPlans.length}개`);
    console.log(`   - 주간 계획 행: ${userWithTimeManagement.weeklyPlanRows.length}개`);

    // 7. 시간 슬롯 상세 조회
    const timeSlots = userWithTimeManagement.weeklySchedules[0]?.timeSlots || [];
    console.log(`   - 시간 슬롯: ${timeSlots.length}개`);
    
    if (timeSlots.length > 0) {
      console.log('     첫 번째 슬롯:', {
        day: timeSlots[0].day,
        time: `${timeSlots[0].startTime}-${timeSlots[0].endTime}`,
        activity: timeSlots[0].activity
      });
    }

    // 8. 일일 학습 계획 상세 조회
    const dailyPlan = userWithTimeManagement.monthlyPlans[0]?.dailyStudyPlan;
    if (dailyPlan) {
      console.log(`   - 학습 태도: ${dailyPlan.learningAttitudes.length}개`);
      console.log(`   - 과목별 내용: ${dailyPlan.subjectContents.length}개`);
    }

    console.log('\n🎉 모든 테스트 완료! 시간관리 DB가 정상적으로 작동합니다.');

  } catch (error) {
    console.error('❌ 테스트 중 오류 발생:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testTimeManagementDB();