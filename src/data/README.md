# 데이터 파일 구조

## 📁 폴더 구조

### 🔹 onboarding/ - 온보딩 데이터
사용자 온보딩 과정에서 사용되는 정적 데이터
- `intro-content.json` - 플랫폼 소개 내용
- `philosophy-content.json` - 경영 철학 및 교육 방침
- `program-info.json` - 프로그램 정보 및 안내

### 🔹 psychology/ - 심리검사 데이터
심리검사 시스템에서 사용되는 데이터
- `questions.json` - 심리검사 질문 데이터
- `categories.json` - 성격 유형 카테고리 정보

### 🔹 courses/ - 코스 데이터
각 학습 코스별 정보 및 콘텐츠
- `self-improvement.json` - 자기역량 강화 캠프 데이터
- `ai-learning.json` - AI 학습 진학 캠프 데이터
- `ai-clinic.json` - AI 학습 클리닉 데이터

### 🔹 metacognition/ - 메타인지 데이터
메타인지 탐구 관련 데이터
- `thinking-strategies.json` - 사고 전략 데이터
- `reflection-prompts.json` - 성찰 질문 및 프롬프트

## 📋 데이터 파일 규칙

1. **JSON 형식**: 모든 데이터는 JSON 형식으로 저장
2. **다국어 지원**: 향후 국제화를 고려한 구조
3. **계층적 구조**: 논리적 계층 구조로 데이터 조직화
4. **검증 가능**: 타입 정의와 일치하는 데이터 구조
5. **업데이트 용이**: 개발자가 쉽게 수정 가능한 구조