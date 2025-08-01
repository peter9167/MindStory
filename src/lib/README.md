# 라이브러리 및 유틸리티

## 📁 폴더 구조

### 🔹 auth/ - 인증 관련
향후 Clerk를 활용한 인증 시스템 구현 예정
- 사용자 인증 및 권한 관리
- 세션 관리
- 보안 관련 기능

### 🔹 database/ - 데이터베이스 관련
향후 Supabase를 활용한 데이터베이스 연동 예정
- 데이터 CRUD 작업
- 실시간 데이터 동기화
- 백업 및 복원

### 🔹 ai/ - AI 서비스
AI 기반 기능들을 위한 서비스 모듈들
- `psychology-analyzer.ts` - 심리 분석 AI
- `learning-recommender.ts` - 학습 추천 AI
- `metacognition-guide.ts` - 메타인지 가이드 AI
- `coach.ts` - AI 코치 시스템

### 🔹 utils/ - 유틸리티 함수
공통으로 사용되는 유틸리티 함수들
- `formatters.ts` - 데이터 포맷팅
- `validators.ts` - 입력 데이터 검증
- `constants.ts` - 상수 정의

## 📋 설계 원칙

1. **모듈화**: 기능별로 분리된 독립적 모듈
2. **확장성**: 향후 기능 추가를 고려한 구조
3. **재사용성**: 여러 컴포넌트에서 활용 가능
4. **타입 안정성**: TypeScript 완전 지원
5. **성능 최적화**: 효율적인 알고리즘 적용