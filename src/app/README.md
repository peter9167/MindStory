# AI 교육 플랫폼 페이지 구조

## 📁 폴더 구조

### 🔹 onboarding/ - 온보딩 및 안내
- `intro/` - 플랫폼 소개 메인 페이지
- `business-philosophy/` - 경영 철학 및 교육 방침 
- `programs/` - 프로그램 안내
- `membership/` - 회원가입 및 가입 절차
- `how-to-use/` - 사용법 가이드

### 🔹 self-improvement/ - 자기역량 강화 캠프
- `camp-main/` - 캠프 메인 페이지
- `psychology-test/` - 심리검사 및 성격 유형 분석
- `self-analysis/` - 자기 유형 탐구
- `self-expression/` - 자기 유형 표현
- `self-development/` - 자기 유형 개발
- `behavior-modification/` - 행동 수정 프로그램

### 🔹 ai-learning/ - AI 학습 진학 캠프
- `camp-main/` - 캠프 메인 페이지
- `time-management/` - 시간 관리 전략
- `preview-strategy/` - 예습 전략
- `review-strategy/` - 복습 4단계 솔루션
- `exam-strategy/` - 시험 전략
- `focus-strategy/` - 집중(수업) 전략

### 🔹 ai-clinic/ - AI 학습 클리닉
- `clinic-main/` - 클리닉 메인 페이지
- `diagnosis/` - 학습 진단
- `problem-analysis/` - 자기 문제 분석
- `strategy-design/` - 전략 설계
- `intensive-tuning/` - 집중 투닝
- `growth-maintenance/` - 성장과 유지 관리
  - `metacognition/` - 메타인지 탐구 (핵심 기능)
    - `self-awareness/` - 자기인식
    - `thinking-strategies/` - 사고전략
    - `learning-monitoring/` - 학습모니터링
    - `reflection-practice/` - 성찰연습
- `subject-literacy/` - 교과 문해 연습
- `guidance-plan/` - 지도안

### 🔹 dashboard/ - 사용자 대시보드
- `main/` - 대시보드 메인
- `progress/` - 진도 관리
- `analytics/` - 학습 분석
- `settings/` - 설정

## 📋 페이지 파일 규칙

- 각 폴더는 `page.tsx` 파일을 포함
- Next.js 15 App Router 구조 사용
- TypeScript 및 Tailwind CSS 적용
- 반응형 디자인 구현
- 접근성 고려한 UI/UX 설계

## 🎯 주요 특징

1. **체계적인 학습 경로**: 온보딩 → 캠프 → 클리닉 → 대시보드
2. **개인 맞춤형**: 심리검사 기반 맞춤형 학습 전략
3. **메타인지 중심**: 학습 과정 자체에 대한 인식과 조절
4. **AI 기반**: 인공지능을 활용한 학습 분석 및 추천
5. **지속적 관리**: 성장과 유지 관리를 위한 체계적 접근