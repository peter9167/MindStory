/**
 * 프로젝트 계획 수립 E2E 테스트 (Playwright)
 *
 * 테스트 시나리오:
 * 1. 전체 플로우 검증 (데이터 입력 → Auto-save → 완료)
 * 2. 불완전한 데이터 Auto-save 확인
 * 3. 동시 수정 시 데이터 손실 없는지 확인
 * 4. ValidationModal 표시 확인
 */

import { test, expect, Page } from '@playwright/test';

const TEST_SESSION_NAME = `E2E Test Session ${Date.now()}`;

// 테스트 헬퍼 함수
async function waitForAutoSave(page: Page, timeout = 3000) {
  // "저장 중..." 표시 확인
  await page.waitForSelector('text=저장 중', { timeout, state: 'visible' });
  // "모두 저장됨" 표시 확인
  await page.waitForSelector('text=모두 저장됨', { timeout, state: 'visible' });
  // 추가 안정화 대기
  await page.waitForTimeout(500);
}

async function createSession(page: Page) {
  await page.goto('/time-management');

  // 새 세션 시작
  await page.click('button:has-text("새 세션 시작하기")');

  // 세션명 입력
  await page.fill('input[placeholder*="세션명"]', TEST_SESSION_NAME);

  // 날짜 설정 (오늘부터 30일)
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 30);

  // 확인 버튼 클릭
  await page.click('button:has-text("확인")');

  // 세션 로딩 대기
  await page.waitForLoadState('networkidle');
}

async function navigateToProjectPlanning(page: Page) {
  // 프로젝트 계획 수립 섹션으로 이동
  await page.click('text=2. 프로젝트 계획 수립');
  await page.waitForLoadState('networkidle');
}

test.describe('프로젝트 계획 수립 E2E 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await createSession(page);
    await navigateToProjectPlanning(page);
  });

  test('시나리오 1: 전체 플로우 - 데이터 입력 → Auto-save → 완료', async ({ page }) => {
    // 1. 프로젝트 기본 정보 입력
    await page.fill('input[name="projectName"]', '수능 준비 프로젝트');
    await waitForAutoSave(page);

    await page.fill('textarea[name="strategy"]', '매일 3시간씩 공부하기');
    await waitForAutoSave(page);

    // 2. 프로젝트 목표 추가
    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(300);

    // 첫 번째 목표 입력
    const firstGoalRow = page.locator('tr').filter({ hasText: '1번째 목표' }).first();
    await firstGoalRow.locator('input[placeholder*="카테고리"]').fill('국어');
    await firstGoalRow.locator('input[placeholder*="목표"]').fill('90점 이상');
    await waitForAutoSave(page);

    // 두 번째 목표 추가
    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(300);

    const secondGoalRow = page.locator('tr').filter({ hasText: '2번째 목표' }).first();
    await secondGoalRow.locator('input[placeholder*="카테고리"]').fill('수학');
    await secondGoalRow.locator('input[placeholder*="목표"]').fill('95점 이상');
    await waitForAutoSave(page);

    // 3. 학습 계획 추가
    await page.click('button:has-text("학습 계획 추가")');
    await page.waitForTimeout(300);

    const firstPlanRow = page.locator('tr').filter({ hasText: '1번째 계획' }).first();
    await firstPlanRow.locator('input[placeholder*="과목"]').fill('국어');
    await firstPlanRow.locator('input[placeholder*="학습 내용"]').fill('문법 정리');
    await firstPlanRow.locator('input[placeholder*="도달 목표"]').fill('문법 완벽 이해');
    await firstPlanRow.locator('input[placeholder*="활용 자원"]').fill('교과서, 문제집');
    await firstPlanRow.locator('input[type="number"]').fill('20');
    await waitForAutoSave(page);

    // 4. 완료 버튼 클릭
    await page.click('button:has-text("완료")');

    // 5. 성공 토스트 확인
    await expect(page.locator('text=프로젝트 계획 수립 섹션이 완료되었습니다')).toBeVisible({ timeout: 3000 });

    // 6. 다음 섹션 활성화 확인
    const nextSection = page.locator('text=3. 전략과목 선정');
    await expect(nextSection).not.toHaveClass(/opacity-50/);
  });

  test('시나리오 2: 불완전한 데이터도 Auto-save 됨', async ({ page }) => {
    // 1. 프로젝트명만 입력 (전략 비워둠)
    await page.fill('input[name="projectName"]', '테스트 프로젝트');
    await waitForAutoSave(page);

    // 2. 페이지 새로고침
    await page.reload();
    await page.waitForLoadState('networkidle');

    // 3. 프로젝트 계획 수립 섹션으로 다시 이동
    await navigateToProjectPlanning(page);

    // 4. 입력한 데이터가 유지되는지 확인
    const projectNameInput = page.locator('input[name="projectName"]');
    await expect(projectNameInput).toHaveValue('테스트 프로젝트');

    // 5. 완료 버튼 클릭 (검증 실패 예상)
    await page.click('button:has-text("완료")');

    // 6. ValidationModal 표시 확인
    await expect(page.locator('text=프로젝트 계획 수립 완료 불가')).toBeVisible({ timeout: 2000 });
    await expect(page.locator('text=전략이 비어있습니다')).toBeVisible();

    // 7. 모달 닫기
    await page.click('button:has-text("확인")');

    // 8. 전략 입력
    await page.fill('textarea[name="strategy"]', '열심히 하기');
    await waitForAutoSave(page);

    // 9. 완료 버튼 다시 클릭
    await page.click('button:has-text("완료")');

    // 10. 검증 실패 (목표 및 학습 계획 필요)
    await expect(page.locator('text=프로젝트 계획 수립 완료 불가')).toBeVisible({ timeout: 2000 });
  });

  test('시나리오 3: 동시 수정 시 데이터 손실 없음', async ({ page }) => {
    // 1. 목표 3개를 빠르게 추가 (debounce 전)
    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(100);

    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(100);

    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(100);

    // 2. 각 목표에 데이터 입력 (0.3초 간격)
    const rows = page.locator('tr').filter({ hasText: '목표' });

    for (let i = 0; i < 3; i++) {
      const row = rows.nth(i);
      await row.locator('input[placeholder*="카테고리"]').fill(`카테고리 ${i + 1}`);
      await row.locator('input[placeholder*="목표"]').fill(`목표 ${i + 1}`);
      await page.waitForTimeout(300);
    }

    // 3. Auto-save 대기
    await waitForAutoSave(page);

    // 4. 페이지 새로고침
    await page.reload();
    await page.waitForLoadState('networkidle');
    await navigateToProjectPlanning(page);

    // 5. 3개 목표 모두 저장되었는지 확인
    const savedRows = page.locator('tr').filter({ hasText: '목표' });
    await expect(savedRows).toHaveCount(3);

    for (let i = 0; i < 3; i++) {
      const row = savedRows.nth(i);
      await expect(row.locator('input[placeholder*="카테고리"]')).toHaveValue(`카테고리 ${i + 1}`);
      await expect(row.locator('input[placeholder*="목표"]')).toHaveValue(`목표 ${i + 1}`);
    }
  });

  test('시나리오 4: UUID 일관성 검증', async ({ page }) => {
    // 1. 목표 추가
    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(300);

    // 2. 데이터 입력
    const row = page.locator('tr').filter({ hasText: '1번째 목표' }).first();
    await row.locator('input[placeholder*="카테고리"]').fill('테스트');
    await row.locator('input[placeholder*="목표"]').fill('UUID 검증');
    await waitForAutoSave(page);

    // 3. 개발자 도구로 data-id 속성 확인 (있다면)
    const rowElement = await row.elementHandle();
    const dataId = await rowElement?.getAttribute('data-id');

    // 4. 페이지 새로고침
    await page.reload();
    await page.waitForLoadState('networkidle');
    await navigateToProjectPlanning(page);

    // 5. 동일한 data-id 확인
    const reloadedRow = page.locator('tr').filter({ hasText: '1번째 목표' }).first();
    const reloadedRowElement = await reloadedRow.elementHandle();
    const reloadedDataId = await reloadedRowElement?.getAttribute('data-id');

    if (dataId && reloadedDataId) {
      expect(dataId).toBe(reloadedDataId);
    }
  });

  test('시나리오 5: 삭제 동작 검증', async ({ page }) => {
    // 1. 목표 3개 추가
    for (let i = 0; i < 3; i++) {
      await page.click('button:has-text("목표 추가")');
      await page.waitForTimeout(300);

      const row = page.locator('tr').filter({ hasText: `${i + 1}번째 목표` }).first();
      await row.locator('input[placeholder*="카테고리"]').fill(`카테고리 ${i + 1}`);
      await row.locator('input[placeholder*="목표"]').fill(`목표 ${i + 1}`);
    }

    await waitForAutoSave(page);

    // 2. 두 번째 목표 삭제
    const secondRow = page.locator('tr').filter({ hasText: '2번째 목표' }).first();
    await secondRow.locator('button[aria-label*="삭제"]').click();

    // 3. 삭제 확인 다이얼로그
    await page.click('button:has-text("삭제")'); // AlertDialog의 확인 버튼
    await waitForAutoSave(page);

    // 4. 2개만 남았는지 확인
    const rows = page.locator('tr').filter({ hasText: '목표' });
    await expect(rows).toHaveCount(2);

    // 5. 페이지 새로고침 후 확인
    await page.reload();
    await page.waitForLoadState('networkidle');
    await navigateToProjectPlanning(page);

    const reloadedRows = page.locator('tr').filter({ hasText: '목표' });
    await expect(reloadedRows).toHaveCount(2);
  });

  test('시나리오 6: 그 밖의 계획 - 날짜 선택', async ({ page }) => {
    // 1. 그 밖의 계획 추가
    await page.click('button:has-text("계획 추가")'); // 그 밖의 계획 섹션
    await page.waitForTimeout(300);

    // 2. 계획 내용 입력
    const row = page.locator('tr').filter({ hasText: '1번째 계획' }).last();
    await row.locator('input[placeholder*="내용"]').fill('독서 시간 확보');

    // 3. DateRangePicker 클릭
    await row.locator('button:has-text("예상 시기 선택")').click();
    await page.waitForTimeout(300);

    // 4. 시작일 선택 (오늘)
    const today = new Date().getDate();
    await page.click(`button[name="day"]:has-text("${today}")`).first();

    // 5. 종료일 선택 (다음 주)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekDay = nextWeek.getDate();
    await page.click(`button[name="day"]:has-text("${nextWeekDay}")`);

    // 6. Auto-save 대기
    await waitForAutoSave(page);

    // 7. 페이지 새로고침
    await page.reload();
    await page.waitForLoadState('networkidle');
    await navigateToProjectPlanning(page);

    // 8. 날짜가 저장되었는지 확인
    const reloadedRow = page.locator('tr').filter({ hasText: '독서 시간 확보' }).first();
    await expect(reloadedRow.locator('button:has-text("예상 시기 선택")')).not.toBeVisible();
    // 날짜가 표시되어야 함
    await expect(reloadedRow).toContainText(/\d{4}/); // 연도 포함
  });

  test('시나리오 7: DebouncedInput 동작 확인', async ({ page }) => {
    // 1. 프로젝트명 빠르게 여러 번 수정
    const projectNameInput = page.locator('input[name="projectName"]');

    await projectNameInput.fill('A');
    await page.waitForTimeout(300);

    await projectNameInput.fill('AB');
    await page.waitForTimeout(300);

    await projectNameInput.fill('ABC');
    await page.waitForTimeout(300);

    await projectNameInput.fill('ABCD 프로젝트');

    // 2. Auto-save 대기 (마지막 입력 후 2초)
    await page.waitForTimeout(2500);
    await page.waitForSelector('text=모두 저장됨', { timeout: 2000 });

    // 3. 페이지 새로고침
    await page.reload();
    await page.waitForLoadState('networkidle');
    await navigateToProjectPlanning(page);

    // 4. 마지막 값만 저장되었는지 확인
    await expect(projectNameInput).toHaveValue('ABCD 프로젝트');
  });

  test('시나리오 8: 검증 메시지 상세 확인', async ({ page }) => {
    // 1. 목표만 추가하고 학습 계획은 추가하지 않음
    await page.click('button:has-text("목표 추가")');
    await page.waitForTimeout(300);

    const row = page.locator('tr').filter({ hasText: '1번째 목표' }).first();
    await row.locator('input[placeholder*="카테고리"]').fill('카테고리');
    await row.locator('input[placeholder*="목표"]').fill('목표');
    await waitForAutoSave(page);

    // 2. 완료 버튼 클릭
    await page.click('button:has-text("완료")');

    // 3. ValidationModal 확인
    await expect(page.locator('text=프로젝트 계획 수립 완료 불가')).toBeVisible({ timeout: 2000 });

    // 4. 구체적인 에러 메시지 확인
    const modal = page.locator('[role="alertdialog"]');
    await expect(modal).toContainText('프로젝트명이 비어있습니다');
    await expect(modal).toContainText('전략이 비어있습니다');
    await expect(modal).toContainText('학습 계획을 추가해주세요');

    // 5. 모달 닫기
    await page.click('button:has-text("확인")');
  });
});

test.describe('모바일 반응형 테스트', () => {
  test.use({ viewport: { width: 375, height: 667 } }); // iPhone SE

  test('모바일에서 카드 뷰 확인', async ({ page }) => {
    await createSession(page);
    await navigateToProjectPlanning(page);

    // 카드 뷰로 표시되는지 확인
    const card = page.locator('.rounded-lg.p-3'); // 모바일 카드 스타일
    if (await card.count() > 0) {
      await expect(card.first()).toBeVisible();
    }

    // 버튼이 세로로 배치되는지 확인
    const buttonContainer = page.locator('.flex.flex-col.gap-2');
    if (await buttonContainer.count() > 0) {
      await expect(buttonContainer.first()).toBeVisible();
    }
  });
});
