# Camp 유저 진로성격 직접 입력 시스템 ERD

## 개요

Camp 유저를 위한 진로성격 직접 입력 시스템의 데이터베이스 구조를 설명합니다.
기존 설문 기반 시스템과 공존하며, inputMethod 필드를 통해 구분됩니다.

## ERD 다이어그램

```mermaid
erDiagram
    User ||--o{ CareerPersonalityResult : "has many"
    CareerPersonalityResult ||--|| CareerPersonalityResultDetail : "has one"
    CareerPersonalityResult ||--o| CareerPersonalityAnalysis : "has one (camp only)"
    CareerPersonalityResult ||--o{ CareerPersonalityResponse : "has many (survey only)"

    User {
        uuid id PK
        string email
        string name
        string profile_img_url
        string school
        string grade
        string address
        string phone_number
        enum oauth_provider "google|kakao|naver"
        string oauth_id
        enum user_type "general|camp"
        boolean profile_completed
        timestamp created_at
        timestamp updated_at
    }

    CareerPersonalityResult {
        bigint id PK
        uuid user_id FK
        string recommended_career_code
        enum input_method "survey|direct"
        text summary
        timestamp created_at
        timestamp updated_at
    }

    CareerPersonalityResultDetail {
        bigint id PK
        bigint result_id FK
        int r_personality_score
        int r_ability_score
        int r_total_score
        int i_personality_score
        int i_ability_score
        int i_total_score
        int a_personality_score
        int a_ability_score
        int a_total_score
        int s_personality_score
        int s_ability_score
        int s_total_score
        int e_personality_score
        int e_ability_score
        int e_total_score
        int c_personality_score
        int c_ability_score
        int c_total_score
    }

    CareerPersonalityAnalysis {
        bigint id PK
        bigint career_result_id FK "UNIQUE"
        text major_field
        text major_department
        text suitable_job
        text personality_traits
        text work_traits
        text learning_preference
        text comprehensive_profile
        timestamp created_at
        timestamp updated_at
    }

    CareerPersonalityResponse {
        bigint id PK
        bigint result_id FK
        bigint question_id FK
        boolean personality_response
        boolean ability_response
        timestamp created_at
    }
```

## 테이블별 상세 설명

### 1. User (사용자)

기존 사용자 테이블로, `user_type` 필드를 통해 general/camp 구분

**Camp 유저 관련 필드**:
- `user_type`: 'camp' 값으로 설정
- `profile_completed`: 프로필 완성 여부

### 2. CareerPersonalityResult (진로성격 결과)

**기존 필드 + 신규 필드**:
- `input_method`: 'survey' (설문) | 'direct' (직접입력) 구분
- **General 유저**: input_method = 'survey'
- **Camp 유저**: input_method = 'direct'

### 3. CareerPersonalityResultDetail (진로성격 상세 점수)

**RIASEC 6개 유형별 점수 저장**:
- 각 유형별로 성격점수, 능력점수, 총점수 3개 필드
- 총 18개 필드 (R,I,A,S,E,C × 3)
- **Camp 유저**: 직접 입력된 점수 저장
- **General 유저**: 설문 응답 기반 계산된 점수 저장

### 4. CareerPersonalityAnalysis (진로성격 분석) - 신규

**Camp 유저 전용 테이블**:
- `career_result_id`: CareerPersonalityResult와 1:1 관계 (UNIQUE)
- **6개 입력 필드**: 전공계열, 전공학과, 적합직업, 성격특성, 작업특성, 선호학습
- **1개 자동 생성 필드**: 종합프로파일
- inputMethod가 'direct'인 결과에만 연결됨

### 5. CareerPersonalityResponse (진로성격 응답)

**General 유저 전용**:
- 설문 기반 시스템에서만 사용
- inputMethod가 'survey'인 결과에만 연결됨
- Camp 유저는 이 테이블을 사용하지 않음

## 데이터 플로우

### General 유저 (설문 기반)

```
1. 사용자 설문 응답
   ↓
2. CareerPersonalityResult 생성 (inputMethod: 'survey')
   ↓
3. CareerPersonalityResponse 저장 (설문 응답)
   ↓
4. CareerPersonalityResultDetail 생성 (점수 계산)
   ↓
5. 진로코드 계산 및 저장
```

### Camp 유저 (직접 입력)

```
1. RIASEC 점수 직접 입력
   ↓
2. CareerPersonalityResult 생성 (inputMethod: 'direct')
   ↓
3. CareerPersonalityResultDetail 생성 (입력 점수)
   ↓
4. 진로코드 자동 계산
   ↓
5. CareerPersonalityAnalysis 빈 레코드 생성
   ↓
6. 6개 분석 필드 사용자 입력
   ↓
7. 종합 프로파일 자동 생성
```

## 인덱스 설계

### 성능 최적화를 위한 인덱스

```sql
-- 사용자별 최신 결과 조회 최적화
CREATE INDEX idx_career_result_user_method_date 
ON career_personality_results (user_id, input_method, created_at DESC);

-- 분석 데이터 조회 최적화  
CREATE INDEX idx_analysis_career_result 
ON career_personality_analysis (career_result_id);

-- 상세 점수 조회 최적화
CREATE INDEX idx_detail_result 
ON career_personality_result_details (result_id);
```

## 제약 조건

### 데이터 무결성

1. **사용자 타입 제약**:
   - input_method = 'direct' ⇔ user_type = 'camp'
   - input_method = 'survey' ⇔ user_type = 'general'

2. **점수 범위 제약**:
   - 모든 RIASEC 점수는 0-100 범위

3. **관계 제약**:
   - CareerPersonalityAnalysis는 input_method = 'direct'인 결과만 참조
   - CareerPersonalityResponse는 input_method = 'survey'인 결과만 참조

4. **유니크 제약**:
   - CareerPersonalityAnalysis.career_result_id는 유니크

## 마이그레이션 전략

### 기존 데이터 마이그레이션

1. **기존 CareerPersonalityResult**:
   - 모든 기존 레코드의 input_method를 'survey'로 설정

2. **신규 테이블 생성**:
   - CareerPersonalityAnalysis 테이블 생성
   - 필요한 인덱스 생성

3. **제약 조건 추가**:
   - input_method enum 추가
   - 관련 제약 조건 추가

## 확장성 고려사항

### 향후 확장 가능성

1. **새로운 입력 방식**:
   - input_method enum에 새 값 추가 가능
   - 예: 'hybrid', 'ai_assisted' 등

2. **추가 분석 필드**:
   - CareerPersonalityAnalysis에 새 컬럼 추가 가능
   - NULL 허용으로 기존 데이터 영향 없음

3. **다른 유형 테스트**:
   - 동일한 패턴으로 학습유형, 역량유형 등 확장 가능

## 백업 및 복구 전략

### 데이터 백업

1. **정기 백업**:
   - 전체 데이터베이스 백업 (일 1회)
   - 트랜잭션 로그 백업 (시간별)

2. **테이블별 백업**:
   - 중요 테이블 별도 백업
   - 사용자 입력 데이터 우선 보호

### 복구 시나리오

1. **부분 데이터 손실**:
   - 테이블별 복구
   - 관계 무결성 검증

2. **전체 시스템 장애**:
   - 전체 백업에서 복구
   - 데이터 일관성 확인

이 ERD를 기반으로 안정적이고 확장 가능한 데이터베이스 구조를 운영할 수 있습니다. 🗄️