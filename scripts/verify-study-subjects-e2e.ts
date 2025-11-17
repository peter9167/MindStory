#!/usr/bin/env tsx
/**
 * StudySubject E2E (End-to-End) 테스트 스크립트
 *
 * 목적: 실제 API 호출을 통해 전체 플로우를 검증
 *
 * 검증 항목:
 * 1. API 인증 (JWT 토큰)
 * 2. POST/PUT/GET 엔드포인트 동작
 * 3. Zod 검증 로직
 * 4. 에러 핸들링
 * 5. 실제 사용자 플로우 시뮬레이션
 */

import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import { generateAccessToken } from '../src/lib/auth';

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

// 서버 URL (환경변수 또는 기본값)
const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';

// 테스트 환경 설정
async function setupTestEnvironment() {
  console.log('\n🔧 E2E 테스트 환경 설정 중...\n');

  // 테스트 유저 생성
  const testUser = await prisma.user.upsert({
    where: { email: 'e2e-test@example.com' },
    update: {},
    create: {
      id: uuidv4(),
      email: 'e2e-test@example.com',
      name: 'E2E Test User',
      oauthProvider: 'google',
      oauthId: 'e2e-test-oauth-id'
    }
  });

  // 테스트 세션 생성
  const testSession = await prisma.timeManagementSession.create({
    data: {
      id: uuidv4(),
      userId: testUser.id,
      sessionName: `E2E Test ${new Date().toISOString()}`,
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      currentStep: 1
    }
  });

  // JWT 토큰 생성
  const accessToken = generateAccessToken(testUser);

  console.log(`✅ 테스트 유저: ${testUser.email}`);
  console.log(`✅ 테스트 세션: ${testSession.id}`);
  console.log(`✅ Access Token 생성 완료\n`);

  return { testUser, testSession, accessToken };
}

// 테스트 정리
async function cleanup(sessionId: string, userId: string) {
  console.log('\n🧹 테스트 데이터 정리 중...\n');

  await prisma.studySubject.deleteMany({ where: { sessionId } });
  await prisma.timeManagementSession.delete({ where: { id: sessionId } });
  await prisma.user.delete({ where: { id: userId } });

  console.log('✅ 정리 완료\n');
}

// API 호출 헬퍼
async function apiCall(
  endpoint: string,
  options: RequestInit,
  token: string
): Promise<{ ok: boolean; status: number; data: any }> {
  const url = `${API_BASE_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    }
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return {
    ok: response.ok,
    status: response.status,
    data
  };
}

// E2E Test 1: GET - 초기 빈 데이터 조회
async function e2eTest1_InitialGet(sessionId: string, token: string) {
  console.log('\n📝 E2E Test 1: 초기 빈 데이터 조회 (GET)\n');

  const result = await apiCall(
    `/api/time-management/study-subjects?sessionId=${sessionId}`,
    { method: 'GET' },
    token
  );

  console.log(`   GET 요청: /api/time-management/study-subjects?sessionId=${sessionId}`);
  console.log(`   응답 상태: ${result.status}`);

  const responseData = result.data?.data || result.data;
  const passed = result.ok && Array.isArray(responseData) && responseData.length === 0;
  addResult(
    'E2E Test 1: 초기 GET',
    passed,
    passed
      ? '초기 상태에서 빈 배열을 반환함'
      : 'GET 요청 실패 또는 예상과 다른 응답',
    { status: result.status, dataLength: responseData?.length }
  );

  return responseData;
}

// E2E Test 2: PUT - 새 항목 추가 (Auto-save)
async function e2eTest2_CreateItems(sessionId: string, token: string) {
  console.log('\n📝 E2E Test 2: 새 항목 추가 (PUT)\n');

  const item1Id = uuidv4();
  const item2Id = uuidv4();

  const newItems = [
    {
      id: item1Id,
      subject: '수학',
      textbookName: '정석',
      publisher: '출판사A',
      purpose: '수능 대비',
      priority: '높음',
      weeklyHours: 10,
      learningPeriod: '3개월',
      rolePerformance: '주도적'
    },
    {
      id: item2Id,
      subject: '영어',
      textbookName: '문법',
      publisher: null,
      purpose: '기초 다지기',
      priority: '보통',
      weeklyHours: 5,
      learningPeriod: '2개월',
      rolePerformance: null
    }
  ];

  console.log(`   클라이언트 UUID 생성: item1=${item1Id}, item2=${item2Id}`);

  const result = await apiCall(
    `/api/time-management/study-subjects`,
    {
      method: 'PUT',
      body: JSON.stringify({ sessionId, data: newItems })
    },
    token
  );

  console.log(`   PUT 요청: 2개 항목 전송`);
  console.log(`   응답 상태: ${result.status}`);

  const passed = result.ok && result.status === 200;
  addResult(
    'E2E Test 2: PUT (생성)',
    passed,
    passed
      ? 'API를 통해 새 항목이 성공적으로 생성됨'
      : 'PUT 요청 실패',
    { status: result.status, response: result.data }
  );

  return { item1Id, item2Id };
}

// E2E Test 3: GET - 저장된 데이터 확인
async function e2eTest3_VerifyCreated(sessionId: string, token: string, expectedIds: string[]) {
  console.log('\n📝 E2E Test 3: 저장된 데이터 확인 (GET)\n');

  const result = await apiCall(
    `/api/time-management/study-subjects?sessionId=${sessionId}`,
    { method: 'GET' },
    token
  );

  console.log(`   GET 요청: 저장 후 데이터 조회`);
  console.log(`   응답 상태: ${result.status}`);

  const responseData = result.data?.data || result.data;
  const passed =
    result.ok &&
    Array.isArray(responseData) &&
    responseData.length === 2 &&
    responseData.every(item => expectedIds.includes(item.id));

  addResult(
    'E2E Test 3: GET (저장 확인)',
    passed,
    passed
      ? '저장된 데이터가 올바르게 조회됨 (클라이언트 UUID 보존)'
      : 'GET으로 조회한 데이터가 예상과 다름',
    {
      expectedCount: 2,
      actualCount: responseData?.length,
      idsMatch: responseData?.every(item => expectedIds.includes(item.id))
    }
  );

  return responseData;
}

// E2E Test 4: PUT - 항목 업데이트 (Auto-save)
async function e2eTest4_UpdateItem(
  sessionId: string,
  token: string,
  itemId: string,
  currentItems: any[]
) {
  console.log('\n📝 E2E Test 4: 항목 업데이트 (PUT)\n');

  // 기존 항목의 purpose를 수정
  const updatedItems = currentItems.map(item => {
    if (item.id === itemId) {
      return { ...item, purpose: '심화 학습 (수정됨)' };
    }
    return item;
  });

  console.log(`   항목 ${itemId}의 purpose 수정: '심화 학습 (수정됨)'`);

  const result = await apiCall(
    `/api/time-management/study-subjects`,
    {
      method: 'PUT',
      body: JSON.stringify({ sessionId, data: updatedItems })
    },
    token
  );

  console.log(`   PUT 요청: 업데이트된 항목 전송`);
  console.log(`   응답 상태: ${result.status}`);

  // GET으로 확인
  const getResult = await apiCall(
    `/api/time-management/study-subjects?sessionId=${sessionId}`,
    { method: 'GET' },
    token
  );

  const getResponseData = getResult.data?.data || getResult.data;
  const updatedItem = getResponseData?.find(item => item.id === itemId);
  const passed = result.ok && updatedItem?.purpose === '심화 학습 (수정됨)';

  addResult(
    'E2E Test 4: PUT (업데이트)',
    passed,
    passed
      ? 'API를 통해 항목이 성공적으로 업데이트됨 (Upsert UPDATE)'
      : '업데이트 실패',
    { expectedPurpose: '심화 학습 (수정됨)', actualPurpose: updatedItem?.purpose }
  );

  return getResponseData;
}

// E2E Test 5: PUT - 항목 삭제 (notIn 패턴)
async function e2eTest5_DeleteItem(
  sessionId: string,
  token: string,
  keepItemId: string,
  currentItems: any[]
) {
  console.log('\n📝 E2E Test 5: 항목 삭제 (PUT with notIn)\n');

  // 하나만 남기고 삭제 (클라이언트에서 1개만 전송)
  const remainingItems = currentItems.filter(item => item.id === keepItemId);

  console.log(`   클라이언트에서 1개 항목만 전송 (나머지는 삭제됨)`);
  console.log(`   남길 항목 ID: ${keepItemId}`);

  const result = await apiCall(
    `/api/time-management/study-subjects`,
    {
      method: 'PUT',
      body: JSON.stringify({ sessionId, data: remainingItems })
    },
    token
  );

  console.log(`   PUT 요청: 1개 항목만 전송`);
  console.log(`   응답 상태: ${result.status}`);

  // GET으로 확인
  const getResult = await apiCall(
    `/api/time-management/study-subjects?sessionId=${sessionId}`,
    { method: 'GET' },
    token
  );

  const getResponseData = getResult.data?.data || getResult.data;
  const passed = result.ok && getResponseData?.length === 1 && getResponseData[0].id === keepItemId;

  addResult(
    'E2E Test 5: PUT (삭제)',
    passed,
    passed
      ? 'API를 통해 notIn 패턴으로 항목이 삭제됨'
      : '삭제 실패',
    { expectedCount: 1, actualCount: getResponseData?.length }
  );

  return getResponseData;
}

// E2E Test 6: PUT - 불완전한 데이터 (Auto-save 허용)
async function e2eTest6_IncompleteData(sessionId: string, token: string) {
  console.log('\n📝 E2E Test 6: 불완전한 데이터 저장 (Auto-save)\n');

  const incompleteId = uuidv4();

  const incompleteItem = {
    id: incompleteId,
    subject: '체육',
    textbookName: '교과서',
    purpose: '건강',
    // 나머지 필드는 null
    publisher: null,
    priority: null,
    weeklyHours: null,
    learningPeriod: null,
    rolePerformance: null
  };

  console.log(`   불완전한 데이터 전송 (선택 필드 모두 null)`);

  const result = await apiCall(
    `/api/time-management/study-subjects`,
    {
      method: 'PUT',
      body: JSON.stringify({ sessionId, data: [incompleteItem] })
    },
    token
  );

  console.log(`   PUT 요청: 불완전한 항목 전송`);
  console.log(`   응답 상태: ${result.status}`);

  const passed = result.ok && result.status === 200;

  addResult(
    'E2E Test 6: 불완전한 데이터',
    passed,
    passed
      ? 'Auto-save 방식으로 불완전한 데이터가 API를 통해 저장됨'
      : '불완전한 데이터 저장 실패',
    { status: result.status }
  );
}

// E2E Test 7: PUT - Auto-save는 검증 없이 저장 (CLAUDE.md 표준)
async function e2eTest7_AutoSaveNoValidation(sessionId: string, token: string) {
  console.log('\n📝 E2E Test 7: Auto-save는 검증 없이 저장 (CLAUDE.md 표준)\n');

  const invalidItem = {
    id: uuidv4(),
    subject: '',  // 빈 문자열 (불완전한 데이터)
    textbookName: '',
    purpose: ''
  };

  console.log(`   불완전한 데이터 전송 (필수 필드 빈 문자열)`);

  const result = await apiCall(
    `/api/time-management/study-subjects`,
    {
      method: 'PUT',
      body: JSON.stringify({ sessionId, data: [invalidItem] })
    },
    token
  );

  console.log(`   PUT 요청: 불완전한 데이터 전송`);
  console.log(`   응답 상태: ${result.status}`);

  // Auto-save는 검증 없이 200 OK를 반환해야 함 (CLAUDE.md 표준)
  const passed = result.ok && result.status === 200;

  addResult(
    'E2E Test 7: Auto-save 검증 없음',
    passed,
    passed
      ? 'Auto-save 방식으로 검증 없이 불완전한 데이터가 저장됨 (CLAUDE.md 준수)'
      : 'Auto-save가 검증 에러를 반환함 (CLAUDE.md 위반)',
    { expectedStatus: 200, actualStatus: result.status, note: '완료 버튼에서만 검증' }
  );
}

// E2E Test 8: 인증 실패 (잘못된 토큰)
async function e2eTest8_AuthenticationError(sessionId: string) {
  console.log('\n📝 E2E Test 8: 인증 실패 (잘못된 토큰)\n');

  const invalidToken = 'invalid-token-12345';

  console.log(`   잘못된 토큰으로 요청: ${invalidToken}`);

  const result = await apiCall(
    `/api/time-management/study-subjects?sessionId=${sessionId}`,
    { method: 'GET' },
    invalidToken
  );

  console.log(`   GET 요청: 잘못된 토큰 사용`);
  console.log(`   응답 상태: ${result.status}`);

  // 401 Unauthorized를 예상
  const passed = !result.ok && result.status === 401;

  addResult(
    'E2E Test 8: 인증 에러',
    passed,
    passed
      ? '인증 미들웨어가 정상적으로 동작하여 401 에러 반환'
      : '인증 에러 핸들링 실패',
    { expectedStatus: 401, actualStatus: result.status }
  );
}

// 메인 실행
async function main() {
  console.log('='.repeat(60));
  console.log('StudySubject E2E 테스트 시작');
  console.log('API 호출을 통한 전체 플로우 검증');
  console.log('='.repeat(60));

  // 서버 실행 확인
  console.log(`\n⚠️  서버가 ${API_BASE_URL}에서 실행 중이어야 합니다.`);
  console.log(`   npm run dev로 서버를 먼저 시작해주세요.\n`);

  let testUser, testSession, accessToken;

  try {
    // 환경 설정
    const setup = await setupTestEnvironment();
    testUser = setup.testUser;
    testSession = setup.testSession;
    accessToken = setup.accessToken;

    // E2E 테스트 실행
    await e2eTest1_InitialGet(testSession.id, accessToken);

    const { item1Id, item2Id } = await e2eTest2_CreateItems(testSession.id, accessToken);

    const createdItems = await e2eTest3_VerifyCreated(
      testSession.id,
      accessToken,
      [item1Id, item2Id]
    );

    const updatedItems = await e2eTest4_UpdateItem(
      testSession.id,
      accessToken,
      item1Id,
      createdItems
    );

    await e2eTest5_DeleteItem(testSession.id, accessToken, item1Id, updatedItems);

    await e2eTest6_IncompleteData(testSession.id, accessToken);

    await e2eTest7_AutoSaveNoValidation(testSession.id, accessToken);

    await e2eTest8_AuthenticationError(testSession.id);

    // 결과 요약
    console.log('\n' + '='.repeat(60));
    console.log('📊 E2E 테스트 결과 요약');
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
      console.log('\n🎉 모든 E2E 테스트 통과! API가 올바르게 동작합니다.\n');
    } else {
      console.log('\n⚠️  일부 E2E 테스트 실패. 위 결과를 확인하세요.\n');
    }

  } catch (error) {
    console.error('❌ E2E 테스트 실행 중 에러 발생:', error);
    console.error('\n💡 서버가 실행 중인지 확인하세요: npm run dev\n');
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
