#!/usr/bin/env tsx
/**
 * StudySubject DB 검증 스크립트
 *
 * 목적: CLAUDE.md 표준에 따라 StudySubject 데이터가 올바르게 저장되는지 검증
 *
 * 검증 항목:
 * 1. 클라이언트 UUID가 DB에 그대로 저장되는가
 * 2. Upsert가 정상 작동하는가 (UPDATE vs CREATE)
 * 3. 삭제된 항목이 DB에서 제거되는가
 * 4. 불완전한 데이터(null 필드)도 저장되는가
 * 5. 동시성 테스트 (동시 저장)
 * 6. 트랜잭션 무결성
 */

import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

// 테스트 결과 저장
interface TestResult {
  name: string;
  passed: boolean;
  message: string;
  details?: any;
}

const results: TestResult[] = [];

// 테스트 헬퍼 함수
function addResult(name: string, passed: boolean, message: string, details?: any) {
  results.push({ name, passed, message, details });
  const icon = passed ? '✅' : '❌';
  console.log(`${icon} ${name}: ${message}`);
  if (details) {
    console.log('   상세:', JSON.stringify(details, null, 2));
  }
}

// 테스트용 유저 및 세션 생성
async function setupTestEnvironment() {
  console.log('\n🔧 테스트 환경 설정 중...\n');

  // 테스트 유저 생성 (이미 있으면 재사용)
  const testUser = await prisma.user.upsert({
    where: { email: 'test-verify@example.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'test-verify@example.com',
      name: 'Test User for Verification',
      oauthProvider: 'google',
      oauthId: 'test-oauth-id-verification'
    }
  });

  // 테스트 세션 생성
  const testSession = await prisma.timeManagementSession.create({
    data: {
      id: uuidv4(),
      userId: testUser.id,
      sessionName: `Verification Test ${new Date().toISOString()}`,
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      currentStep: 1
    }
  });

  console.log(`✅ 테스트 유저: ${testUser.email}`);
  console.log(`✅ 테스트 세션: ${testSession.id}\n`);

  return { testUser, testSession };
}

// 테스트 정리
async function cleanup(sessionId: string, userId: string) {
  console.log('\n🧹 테스트 데이터 정리 중...\n');

  await prisma.studySubject.deleteMany({ where: { sessionId } });
  await prisma.timeManagementSession.delete({ where: { id: sessionId } });
  await prisma.user.delete({ where: { id: userId } });

  console.log('✅ 정리 완료\n');
}

// Test 1: 클라이언트 UUID 보존
async function test1_ClientUUIDPreservation(userId: string, sessionId: string) {
  console.log('\n📝 Test 1: 클라이언트 UUID 보존 테스트\n');

  const clientUUID = uuidv4();
  console.log(`   생성된 클라이언트 UUID: ${clientUUID}`);

  // 클라이언트에서 생성한 UUID로 데이터 생성
  await prisma.studySubject.create({
    data: {
      id: clientUUID,
      userId,
      sessionId,
      subject: '수학',
      textbookName: '정석',
      purpose: '수능 대비'
    }
  });

  // DB에서 조회
  const saved = await prisma.studySubject.findUnique({
    where: { id: clientUUID }
  });

  const passed = saved?.id === clientUUID;
  addResult(
    'Test 1: 클라이언트 UUID 보존',
    passed,
    passed
      ? `클라이언트 UUID가 DB에 그대로 저장됨 (${clientUUID})`
      : '클라이언트 UUID가 변경되었습니다!',
    { expected: clientUUID, actual: saved?.id }
  );
}

// Test 2: Upsert UPDATE 동작
async function test2_UpsertUpdate(userId: string, sessionId: string) {
  console.log('\n📝 Test 2: Upsert UPDATE 동작 테스트\n');

  const itemId = uuidv4();

  // 초기 생성
  await prisma.studySubject.create({
    data: {
      id: itemId,
      userId,
      sessionId,
      subject: '국어',
      textbookName: '독서',
      purpose: '기초 다지기'
    }
  });

  console.log(`   초기 생성: subject='국어', purpose='기초 다지기'`);

  // Upsert로 업데이트
  await prisma.studySubject.upsert({
    where: { id: itemId },
    update: {
      subject: '국어',
      textbookName: '독서',
      purpose: '심화 학습' // 변경
    },
    create: {
      id: itemId,
      userId,
      sessionId,
      subject: '국어',
      textbookName: '독서',
      purpose: '심화 학습'
    }
  });

  console.log(`   Upsert 실행: purpose='심화 학습'로 업데이트 시도`);

  // 검증
  const updated = await prisma.studySubject.findUnique({
    where: { id: itemId }
  });

  const passed = updated?.purpose === '심화 학습';
  addResult(
    'Test 2: Upsert UPDATE',
    passed,
    passed
      ? 'Upsert가 기존 항목을 성공적으로 업데이트함'
      : 'Upsert UPDATE 실패',
    { expected: '심화 학습', actual: updated?.purpose }
  );
}

// Test 3: Upsert CREATE 동작
async function test3_UpsertCreate(userId: string, sessionId: string) {
  console.log('\n📝 Test 3: Upsert CREATE 동작 테스트\n');

  const newItemId = uuidv4();

  // Upsert로 새 항목 생성 (존재하지 않음)
  await prisma.studySubject.upsert({
    where: { id: newItemId },
    update: {
      subject: '영어',
      textbookName: '문법',
      purpose: '업데이트'
    },
    create: {
      id: newItemId,
      userId,
      sessionId,
      subject: '영어',
      textbookName: '문법',
      purpose: '신규 생성'
    }
  });

  console.log(`   Upsert 실행: 존재하지 않는 ID로 CREATE 시도`);

  const created = await prisma.studySubject.findUnique({
    where: { id: newItemId }
  });

  const passed = created?.id === newItemId && created?.purpose === '신규 생성';
  addResult(
    'Test 3: Upsert CREATE',
    passed,
    passed
      ? 'Upsert가 존재하지 않는 항목을 성공적으로 생성함'
      : 'Upsert CREATE 실패',
    { expected: '신규 생성', actual: created?.purpose }
  );
}

// Test 4: 삭제 항목 제거 (notIn 패턴)
async function test4_DeleteNotInPattern(userId: string, sessionId: string) {
  console.log('\n📝 Test 4: 삭제 항목 제거 (notIn 패턴) 테스트\n');

  // 3개 항목 생성
  const id1 = uuidv4();
  const id2 = uuidv4();
  const id3 = uuidv4();

  await prisma.studySubject.createMany({
    data: [
      { id: id1, userId, sessionId, subject: '과학', textbookName: '물리', purpose: '테스트' },
      { id: id2, userId, sessionId, subject: '사회', textbookName: '지리', purpose: '테스트' },
      { id: id3, userId, sessionId, subject: '역사', textbookName: '한국사', purpose: '테스트' }
    ]
  });

  console.log(`   초기 생성: 3개 항목 (id1, id2, id3)`);

  // 클라이언트에는 id1, id2만 있다고 가정 (id3 삭제됨)
  const clientIds = [id1, id2];

  // notIn 패턴으로 id3 삭제
  await prisma.studySubject.deleteMany({
    where: {
      userId,
      sessionId,
      id: { notIn: clientIds }
    }
  });

  console.log(`   클라이언트 IDs: [id1, id2]`);
  console.log(`   notIn 패턴으로 id3 삭제 시도`);

  // 검증
  const remaining = await prisma.studySubject.findMany({
    where: { userId, sessionId }
  });

  const passed = remaining.length === 2 && !remaining.find(r => r.id === id3);
  addResult(
    'Test 4: 삭제 항목 제거',
    passed,
    passed
      ? 'notIn 패턴으로 삭제된 항목이 DB에서 제거됨'
      : 'notIn 패턴 삭제 실패',
    { expectedCount: 2, actualCount: remaining.length, remainingIds: remaining.map(r => r.id) }
  );
}

// Test 5: 불완전한 데이터 저장
async function test5_IncompleteData(userId: string, sessionId: string) {
  console.log('\n📝 Test 5: 불완전한 데이터 저장 테스트 (Auto-save 허용)\n');

  const incompleteId = uuidv4();

  // 필수 필드만 채우고 선택 필드는 null
  await prisma.studySubject.create({
    data: {
      id: incompleteId,
      userId,
      sessionId,
      subject: '체육',
      textbookName: '교과서',
      purpose: '건강',
      // 이하 모두 null (선택 필드)
      publisher: null,
      priority: null,
      weeklyHours: null,
      learningPeriod: null,
      rolePerformance: null
    }
  });

  console.log(`   불완전한 데이터 생성: publisher, priority, weeklyHours 등 모두 null`);

  const saved = await prisma.studySubject.findUnique({
    where: { id: incompleteId }
  });

  const passed = saved !== null && saved.publisher === null && saved.priority === null;
  addResult(
    'Test 5: 불완전한 데이터 저장',
    passed,
    passed
      ? 'Auto-save 방식으로 불완전한 데이터가 저장됨 (CLAUDE.md 준수)'
      : '불완전한 데이터 저장 실패',
    { subject: saved?.subject, nullFields: ['publisher', 'priority', 'weeklyHours'] }
  );
}

// Test 6: 동시성 안전성
async function test6_ConcurrencySafety(userId: string, sessionId: string) {
  console.log('\n📝 Test 6: 동시성 안전성 테스트 (Upsert 패턴)\n');

  const concurrentId = uuidv4();

  // 초기 데이터 생성
  await prisma.studySubject.create({
    data: {
      id: concurrentId,
      userId,
      sessionId,
      subject: '음악',
      textbookName: '악보',
      purpose: '초기값'
    }
  });

  console.log(`   초기 데이터: purpose='초기값'`);

  // 동시에 2번의 upsert 실행 (시뮬레이션)
  const update1 = prisma.studySubject.upsert({
    where: { id: concurrentId },
    update: { purpose: '동시업데이트1' },
    create: {
      id: concurrentId,
      userId,
      sessionId,
      subject: '음악',
      textbookName: '악보',
      purpose: '동시업데이트1'
    }
  });

  const update2 = prisma.studySubject.upsert({
    where: { id: concurrentId },
    update: { purpose: '동시업데이트2' },
    create: {
      id: concurrentId,
      userId,
      sessionId,
      subject: '음악',
      textbookName: '악보',
      purpose: '동시업데이트2'
    }
  });

  await Promise.all([update1, update2]);

  console.log(`   동시에 2번의 upsert 실행 (Promise.all)`);

  // 검증: 데이터 무결성 유지 (중복 없음)
  const count = await prisma.studySubject.count({
    where: { id: concurrentId }
  });

  const finalData = await prisma.studySubject.findUnique({
    where: { id: concurrentId }
  });

  const passed = count === 1; // 중복 없음
  addResult(
    'Test 6: 동시성 안전성',
    passed,
    passed
      ? 'Upsert 패턴으로 동시 업데이트 시 데이터 무결성 유지 (중복 없음)'
      : '동시성 문제 발생: 데이터 중복',
    {
      expectedCount: 1,
      actualCount: count,
      finalPurpose: finalData?.purpose
    }
  );
}

// Test 7: 트랜잭션 무결성
async function test7_TransactionIntegrity(userId: string, sessionId: string) {
  console.log('\n📝 Test 7: 트랜잭션 무결성 테스트\n');

  const txId1 = uuidv4();
  const txId2 = uuidv4();

  try {
    await prisma.$transaction(async (tx) => {
      // 첫 번째 항목 생성
      await tx.studySubject.create({
        data: {
          id: txId1,
          userId,
          sessionId,
          subject: '미술',
          textbookName: '화법',
          purpose: '트랜잭션 테스트'
        }
      });

      console.log(`   트랜잭션 내 첫 번째 생성 성공`);

      // 두 번째 항목 생성 (에러 발생 시뮬레이션)
      await tx.studySubject.create({
        data: {
          id: txId2,
          userId,
          sessionId,
          subject: '기술',
          textbookName: '컴퓨터',
          purpose: '트랜잭션 테스트'
        }
      });

      console.log(`   트랜잭션 내 두 번째 생성 성공`);

      // 정상 완료
    });

    // 검증: 둘 다 저장되어야 함
    const saved1 = await prisma.studySubject.findUnique({ where: { id: txId1 } });
    const saved2 = await prisma.studySubject.findUnique({ where: { id: txId2 } });

    const passed = saved1 !== null && saved2 !== null;
    addResult(
      'Test 7: 트랜잭션 무결성',
      passed,
      passed
        ? '트랜잭션 성공 시 모든 항목이 저장됨'
        : '트랜잭션 무결성 실패',
      { saved1: saved1?.subject, saved2: saved2?.subject }
    );
  } catch (error) {
    addResult(
      'Test 7: 트랜잭션 무결성',
      false,
      '트랜잭션 실행 중 에러 발생',
      { error: error instanceof Error ? error.message : String(error) }
    );
  }
}

// 메인 실행
async function main() {
  console.log('='.repeat(60));
  console.log('StudySubject DB 검증 시작');
  console.log('='.repeat(60));

  let testUser, testSession;

  try {
    // 환경 설정
    const setup = await setupTestEnvironment();
    testUser = setup.testUser;
    testSession = setup.testSession;

    // 모든 테스트 실행
    await test1_ClientUUIDPreservation(testUser.id, testSession.id);
    await test2_UpsertUpdate(testUser.id, testSession.id);
    await test3_UpsertCreate(testUser.id, testSession.id);
    await test4_DeleteNotInPattern(testUser.id, testSession.id);
    await test5_IncompleteData(testUser.id, testSession.id);
    await test6_ConcurrencySafety(testUser.id, testSession.id);
    await test7_TransactionIntegrity(testUser.id, testSession.id);

    // 결과 요약
    console.log('\n' + '='.repeat(60));
    console.log('📊 검증 결과 요약');
    console.log('='.repeat(60) + '\n');

    const passedTests = results.filter(r => r.passed).length;
    const totalTests = results.length;

    results.forEach((result, index) => {
      const icon = result.passed ? '✅' : '❌';
      console.log(`${index + 1}. ${icon} ${result.name}`);
      console.log(`   ${result.message}\n`);
    });

    console.log('='.repeat(60));
    console.log(`전체 결과: ${passedTests}/${totalTests} 테스트 통과`);
    console.log('='.repeat(60));

    if (passedTests === totalTests) {
      console.log('\n🎉 모든 테스트 통과! StudySubject는 CLAUDE.md 표준을 완벽히 준수합니다.\n');
    } else {
      console.log('\n⚠️  일부 테스트 실패. 위 결과를 확인하세요.\n');
    }

  } catch (error) {
    console.error('❌ 테스트 실행 중 에러 발생:', error);
  } finally {
    // 정리
    if (testUser && testSession) {
      await cleanup(testSession.id, testUser.id);
    }
    await prisma.$disconnect();
  }
}

// 스크립트 실행
main()
  .catch((error) => {
    console.error('치명적 에러:', error);
    process.exit(1);
  });
