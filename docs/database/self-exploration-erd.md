# 자기유형탐구 시스템 ERD

## 개요
자기유형탐구 시스템은 사용자의 진로성격, 역량유형, 성격유형(MBTI), 학습유형을 종합적으로 분석하는 시스템입니다.

## ERD 다이어그램

```mermaid
erDiagram
    users ||--o{ self_type_explorations : has
    users ||--o{ career_personality_results : has
    users ||--o{ competency_results : has
    users ||--o{ personality_type_results : has
    users ||--o{ learning_style_results : has
    
    self_type_explorations ||--o| career_personality_results : references
    self_type_explorations ||--o| competency_results : references
    self_type_explorations ||--o| personality_type_results : references
    self_type_explorations ||--o| learning_style_results : references
    
    career_personality_results ||--|{ career_personality_result_details : has
    career_personality_results ||--|{ career_personality_responses : has
    career_personality_questions ||--o{ career_personality_responses : answered_by
    
    competency_results ||--|{ competency_responses : has
    competency_questions ||--o{ competency_responses : answered_by
    
    personality_type_results ||--|{ personality_type_responses : has
    personality_type_questions ||--o{ personality_type_responses : answered_by
    personality_type_questions ||--|{ personality_type_option_mappings : has
    
    learning_style_results ||--|{ learning_style_responses : has
    learning_style_questions ||--o{ learning_style_responses : answered_by
    learning_style_categories ||--o{ learning_style_questions : categorizes
    
    holland_code_master ||--o{ career_personality_result_details : references
    personality_type_master ||--o{ personality_type_results : references

    users {
        uuid id PK
        string email UK
        string name
        string profile_img_url
        string school
        string grade
        string address
        string phone_number
        enum oauth_provider
        string oauth_id
        enum user_type
        boolean profile_completed
        timestamp created_at
        timestamp updated_at
    }

    self_type_explorations {
        bigint id PK
        uuid user_id FK "UK"
        bigint career_personality_result_id FK
        bigint competency_result_id FK
        bigint personality_type_result_id FK
        bigint learning_style_result_id FK
        text overall_summary
        text recommended_careers
        text development_suggestions
        boolean is_career_personality_completed
        boolean is_competency_completed
        boolean is_personality_type_completed
        boolean is_learning_style_completed
        decimal completion_percentage
        timestamp created_at
        timestamp updated_at
    }

    career_personality_questions {
        bigint id PK
        text question_text
        enum question_type "성격|능력"
        enum holland_code "R|I|A|S|E|C"
        int correct_score
        int incorrect_score
        boolean is_active
        timestamp created_at
    }

    career_personality_results {
        bigint id PK
        uuid user_id FK
        string recommended_career_code
        text summary
        timestamp created_at
        timestamp updated_at
    }

    career_personality_result_details {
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

    career_personality_responses {
        bigint id PK
        bigint result_id FK
        bigint question_id FK
        boolean user_response
        timestamp created_at
    }

    competency_questions {
        bigint id PK
        text question_text
        int very_disagree_score
        int disagree_score
        int agree_score
        int very_agree_score
        enum competency_type
        boolean is_active
        timestamp created_at
    }

    competency_results {
        bigint id PK
        uuid user_id FK
        int integration_score
        int intuition_score
        int cooperation_score
        int emotional_score
        int sequential_score
        int organizational_score
        string dominant_competency
        timestamp created_at
        timestamp updated_at
    }

    competency_responses {
        bigint id PK
        bigint result_id FK
        bigint question_id FK
        enum user_response
        int score
        timestamp created_at
    }

    personality_type_questions {
        bigint id PK
        text question_text
        text option_a
        text option_b
        text option_c
        text option_d
        int question_order
        boolean is_active
        timestamp created_at
    }

    personality_type_option_mappings {
        bigint id PK
        bigint question_id FK
        enum option_code "a|b|c|d"
        int personality_type_id
        int score_weight
    }

    personality_type_results {
        bigint id PK
        uuid user_id FK
        int final_type
        string type_name
        text characteristics
        text recommended_learning_methods
        int type1_score
        int type2_score
        int type3_score
        int type4_score
        int type5_score
        int type6_score
        timestamp created_at
        timestamp updated_at
    }

    personality_type_responses {
        bigint id PK
        bigint result_id FK
        bigint question_id FK
        enum selected_option "a|b|c|d"
        timestamp created_at
    }

    learning_style_categories {
        bigint id PK
        string main_category
        string sub_category
        text description
    }

    learning_style_questions {
        bigint id PK
        bigint category_id FK
        text question_text
        int score
        boolean is_active
        timestamp created_at
    }

    learning_style_results {
        bigint id PK
        uuid user_id FK
        int understanding_score
        int memory_score
        int retention_score
        int attitude_score
        string diagnosis_type
        text interpretation
        text intervention_strategy
        timestamp created_at
        timestamp updated_at
    }

    learning_style_responses {
        bigint id PK
        bigint result_id FK
        bigint question_id FK
        boolean is_selected
        timestamp created_at
    }

    holland_code_master {
        char code PK
        string name_kr
        string name_en
        text description
        text characteristics
    }

    personality_type_master {
        int id PK
        string type_name
        string nickname
        text description
        text strengths
        text weaknesses
        text recommended_careers
        text learning_style
    }
    
```

## 테이블 구조 설명

### 1. 통합 관리 테이블

#### self_type_explorations (자기유형탐구 통합 테이블)
- **역할**: 사용자별 모든 테스트 결과를 통합 관리하는 허브 테이블
- **특징**: 
  - 각 테스트 결과를 참조
  - 전체 완료율 자동 계산
  - 종합 분석 결과 저장

### 2. 진로성격 관련 테이블 (Holland Code 기반)

#### career_personality_questions
- Holland Code 기반 질문 관리
- 성격/능력 타입 구분

#### career_personality_results
- 사용자별 진로성격 테스트 메인 결과

#### career_personality_result_details
- Holland Code별 상세 점수 (R, I, A, S, E, C)
- 성격점수 + 능력점수 = 총점

#### career_personality_responses
- 사용자의 개별 질문 응답 기록

### 3. 역량유형 관련 테이블

#### competency_questions
- 역량유형 질문과 각 선택지별 점수

#### competency_results
- 6가지 역량 점수 (통합, 직관, 협동, 감성, 순차, 정재)

#### competency_responses
- 사용자의 개별 질문 응답 기록

### 4. 성격유형 관련 테이블 (우리만의 6가지 유형)

#### personality_type_questions
- 성격유형 질문과 4개 선택지

#### personality_type_option_mappings
- 각 선택지가 어떤 성격유형에 매핑되는지 정의

#### personality_type_results
- 최종 성격유형과 각 유형별 점수

#### personality_type_responses
- 사용자의 선택 기록

### 5. 학습유형 관련 테이블

#### learning_style_categories
- 학습유형 카테고리 정의 (대분류/소분류)
- 이해전략, 기억전략, 파지전략, 학습태도

#### learning_style_questions
- 각 카테고리별 질문 관리
- 모든 문항 1점 통일

#### learning_style_results
- 사용자별 학습유형 테스트 결과
- 전략별 점수 및 진단 결과 저장
- 진단유형, 해석, 권장 개입 전략 포함

#### learning_style_responses
- 사용자의 선택 여부만 저장 (true/false)

### 6. 마스터 데이터 테이블

#### holland_code_master
- Holland Code 6가지 유형 정의

#### personality_type_master
- 6가지 성격유형 정의

#### learning_style_categories
- 학습유형 9가지 카테고리 정의
- 이해전략(개관하기, 핵심파악), 기억전략(관계짓기, 심상화), 파지전략(조목화, 점검하기), 학습태도(예습전략, 수업전략, 복습전략)

## 주요 설계 원칙

1. **정규화**: 데이터 중복 최소화, 각 정보는 한 곳에만 저장
2. **확장성**: 학습유형 등 향후 추가될 테스트를 위한 구조
3. **무결성**: 외래키와 유니크 제약조건으로 데이터 일관성 보장
4. **성능**: 적절한 인덱스로 조회 성능 최적화
5. **이력관리**: 모든 결과에 created_at, updated_at 포함

## Prisma Schema 변환 시 고려사항

1. **UUID 타입**: PostgreSQL의 UUID 타입 사용 (@db.Uuid)
2. **Enum 타입**: Prisma enum으로 정의
3. **Generated 필드**: completion_percentage는 계산 필드로 구현
4. **Cascade 삭제**: User 삭제 시 관련 데이터 자동 삭제
5. **복합 유니크 키**: @@unique 사용

## 데이터베이스 테이블 구조 (사람이 읽기 쉬운 버전)

### 🏷️ 선택지와 응답 유형들
```
Holland Code: R(현실형), I(탐구형), A(예술형), S(사회형), E(진취형), C(관습형)
질문 타입: personality(성격), ability(능력)  
진로성격 응답: true(맞다), false(아니다)
역량 유형: integration(통합), intuition(직관), cooperation(협동), emotional(감성), sequential(순차), organizational(정재)
역량응답 유형: very_disagree(매우아니다), disagree(아니다), agree(그렇다), very_agree(매우그렇다)
성격유형: 1(이순신형), 2(스티브잡스형), 3(사서형), 4(세종대왕형), 5(피카소형), 6(운동주형)
성격유형 선택지: a, b, c, d
```

### 📊 1. 통합 관리 테이블 (self_type_explorations)
```
컬럼:
- id: 고유 ID
- user_id: 사용자 ID (FK → users)
- career_personality_result_id: 진로성격 결과 ID (FK, 선택)
- competency_result_id: 역량유형 결과 ID (FK, 선택)
- personality_type_result_id: 성격유형 결과 ID (FK, 선택)
- learning_style_result_id: 학습유형 결과 ID (FK, 선택)
- is_career_personality_completed: 진로성격 완료 여부 (true/false)
- is_competency_completed: 역량유형 완료 여부 (true/false)
- is_personality_type_completed: 성격유형 완료 여부 (true/false)
- is_learning_style_completed: 학습유형 완료 여부 (true/false)
- created_at: 생성일
- updated_at: 수정일

역할: 사용자별 모든 테스트 결과를 통합 관리하는 허브
```

### 💼 2. 진로성격 관련 테이블들

#### career_personality_questions (진로성격 질문)
```
컬럼:
- id: 질문 ID
- question_text: 질문 내용 (텍스트)
- question_type: 질문 타입 (성격 or 능력)
- holland_code: Holland 코드 (R, I, A, S, E, C)
- correct_score: "맞다" 선택 시 점수 (기본 1점)
- incorrect_score: "아니다" 선택 시 점수 (기본 0점)
- is_active: 활성화 여부 (true/false)
- created_at: 생성일

선택지: 맞다(1점) / 아니다(0점)
```

#### career_personality_results (진로성격 결과)
```
컬럼:
- id: 결과 ID
- user_id: 사용자 ID (FK → users)
- recommended_career_code: 추천 진로 코드 (예: "RIA")
- summary: 결과 요약 (텍스트)
- created_at: 생성일
- updated_at: 수정일
```

#### career_personality_result_details (진로성격 상세 점수)
```
컬럼:
- id: 상세 ID
- result_id: 결과 ID (FK → career_personality_results)

R(현실형) 점수:
- r_personality_score: R 성격적성 점수
- r_ability_score: R 능력적성 점수
- r_total_score: R 종합 점수 (성격적성 + 능력적성)

I(탐구형) 점수:
- i_personality_score: I 성격적성 점수
- i_ability_score: I 능력적성 점수
- i_total_score: I 종합 점수

A(예술형) 점수:
- a_personality_score: A 성격적성 점수
- a_ability_score: A 능력적성 점수
- a_total_score: A 종합 점수

S(사회형) 점수:
- s_personality_score: S 성격적성 점수
- s_ability_score: S 능력적성 점수
- s_total_score: S 종합 점수

E(진취형) 점수:
- e_personality_score: E 성격적성 점수
- e_ability_score: E 능력적성 점수
- e_total_score: E 종합 점수

C(관습형) 점수:
- c_personality_score: C 성격적성 점수
- c_ability_score: C 능력적성 점수
- c_total_score: C 종합 점수

역할: 홀랜드 코드 6가지 유형별로 성격적성, 능력적성, 종합 점수를 각각 저장
예시: R(현실형) - 성격적성: 65점, 능력적성: 72점, 종합: 137점
```

#### career_personality_responses (진로성격 응답)
```
컬럼:
- id: 응답 ID
- result_id: 결과 ID (FK → career_personality_results)
- question_id: 질문 ID (FK → career_personality_questions)
- user_response: 사용자 응답 (true=맞다, false=아니다)
- created_at: 응답일

역할: 사용자가 각 질문에 "맞다/아니다"로 어떻게 답했는지 기록
점수 계산: 질문 테이블의 correct_score/incorrect_score를 참조하여 계산
```

### 🧠 3. 역량유형 관련 테이블들

#### competency_questions (역량유형 질문)
```
컬럼:
- id: 질문 ID
- question_text: 질문 내용 (텍스트)
- very_disagree_score: "매우아니다" 점수 (기본 1점)
- disagree_score: "아니다" 점수 (기본 2점)
- agree_score: "그렇다" 점수 (기본 3점)
- very_agree_score: "매우그렇다" 점수 (기본 4점)
- competency_type: 역량 유형 (통합/직관/협동/감성/순차/정재)
- is_active: 활성화 여부 (true/false)
- created_at: 생성일
```

#### competency_results (역량유형 결과)
```
컬럼:
- id: 결과 ID
- user_id: 사용자 ID (FK → users)
- integration_score: 통합 점수
- intuition_score: 직관 점수
- cooperation_score: 협동 점수
- emotional_score: 감성 점수
- sequential_score: 순차 점수
- organizational_score: 정재 점수
- created_at: 생성일
- updated_at: 수정일
```

#### competency_responses (역량유형 응답)
```
컬럼:
- id: 응답 ID
- result_id: 결과 ID (FK → competency_results)
- question_id: 질문 ID (FK → competency_questions)
- user_response: 사용자 응답 (매우아니다/아니다/그렇다/매우그렇다)
- created_at: 응답일
```

### 🧩 4. 성격유형 관련 테이블들 (우리만의 6가지 유형)

#### personality_type_questions (성격유형 질문)
```
컬럼:
- id: 질문 ID
- question_text: 질문 내용 (텍스트)
- option_a: A 선택지 (텍스트)
- option_b: B 선택지 (텍스트)
- option_c: C 선택지 (텍스트)
- option_d: D 선택지 (텍스트)
- question_order: 질문 순서
- is_active: 활성화 여부 (true/false)
- created_at: 생성일

예시 질문: "나는 어떤 사람인가?"
- a. 이순신형 유형의 특징
- b. 스티브잡스형 유형의 특징
- c. 사서형 유형의 특징
- d. 세종대왕형 유형의 특징
```

#### personality_type_option_mappings (성격유형 선택지 매핑)
```
컬럼:
- id: 매핑 ID
- question_id: 질문 ID (FK → personality_type_questions)
- option_code: 선택지 (a, b, c, d)
- personality_type_id: 성격유형 ID (1~6)
- score_weight: 가중치 (기본 1)

역할: 각 선택지가 어떤 성격유형에 점수를 주는지 정의
예) 질문1의 a선택지 → 이순신형(타입1)에 1점
```

#### personality_type_results (성격유형 결과)
```
컬럼:
- id: 결과 ID
- user_id: 사용자 ID (FK → users)
- final_type: 최종 성격유형 (1~6 중 하나)
- type_name: 유형명 (예: "이순신형", "스티브잡스형" 등)
- characteristics: 특징 설명 (텍스트)
- recommended_learning_methods: 추천 학습법 (텍스트)
- type1_score: 유형1(이순신형) 점수
- type2_score: 유형2(스티브잡스형) 점수
- type3_score: 유형3(사서형) 점수
- type4_score: 유형4(세종대왕형) 점수
- type5_score: 유형5(피카소형) 점수
- type6_score: 유형6(운동주형) 점수
- created_at: 생성일
- updated_at: 수정일

우리만의 6가지 유형:
1. 이순신형 - 리더십과 책임감, 목표 지향적
2. 스티브잡스형 - 창의성과 혁신, 도전 정신
3. 사서형 - 지식 탐구와 분석, 체계적 사고
4. 세종대왕형 - 소통과 배려, 조화로운 관계
5. 피카소형 - 예술적 감성, 자유로운 표현
6. 운동주형 - 실천과 행동력, 적극적 참여
```

#### personality_type_responses (성격유형 응답)
```
컬럼:
- id: 응답 ID
- result_id: 결과 ID (FK → personality_type_results)
- question_id: 질문 ID (FK → personality_type_questions)
- selected_option: 선택한 답 (a, b, c, d)
- created_at: 응답일
```

### 📚 5. 학습유형 관련 테이블들

#### learning_style_categories (학습유형 카테고리)
```
컬럼:
- id: 카테고리 ID
- main_category: 대분류 (이해전략, 기억전략, 파지전략, 학습태도)
- sub_category: 소분류 (개관하기, 핵심파악, 관계짓기 등)
- description: 설명 (텍스트)

역할: 9가지 학습유형 카테고리 정의
```

#### learning_style_questions (학습유형 질문)
```
컬럼:
- id: 질문 ID
- category_id: 카테고리 ID (FK → learning_style_categories)
- question_text: 질문 내용 (텍스트)
- score: 점수 (모든 문항 1점 통일)
- is_active: 활성화 여부 (true/false)
- created_at: 생성일
```

#### learning_style_results (학습유형 결과)
```
컬럼:
- id: 결과 ID
- user_id: 사용자 ID (FK → users)
- understanding_score: 이해전략 점수
- memory_score: 기억전략 점수
- retention_score: 파지전략 점수
- attitude_score: 학습태도 점수
- diagnosis_type: 진단결과 유형 (예: "체계적 학습자")
- interpretation: 해석 (텍스트)
- intervention_strategy: 권장 개입 전략 (텍스트)
- created_at: 생성일
- updated_at: 수정일
```

#### learning_style_responses (학습유형 응답)
```
컬럼:
- id: 응답 ID
- result_id: 결과 ID (FK → learning_style_results)
- question_id: 질문 ID (FK → learning_style_questions)
- is_selected: 선택 여부 (true=선택함, false=선택안함)
- created_at: 응답일

역할: 각 질문을 선택했는지 안했는지만 저장
```

### 📖 6. 마스터 데이터 테이블들

#### holland_code_master (Holland Code 정의)
```
컬럼:
- code: Holland 코드 (R, I, A, S, E, C)
- name_kr: 한국어 이름 (현실형, 탐구형 등)
- name_en: 영어 이름 (Realistic, Investigative 등)
- description: 설명 (텍스트)
- characteristics: 특징 (텍스트)

역할: Holland Code 6가지 유형의 정보 저장
```

#### personality_type_master (성격유형 정의)
```
컬럼:
- id: 유형 ID (1~6)
- type_name: 유형명 (이순신형, 스티브잡스형 등)
- nickname: 별명 (책임감 있는 리더, 혁신적인 창조자 등)
- description: 설명 (텍스트)
- strengths: 강점 (텍스트)
- weaknesses: 약점 (텍스트)
- recommended_careers: 추천 직업 (텍스트)
- learning_style: 학습 스타일 (텍스트)

역할: 6가지 성격유형의 상세 정보 저장
우리만의 6가지 유형:
1. 이순신형 - 리더십과 책임감
2. 스티브잡스형 - 창의성과 혁신
3. 사서형 - 지식 탐구와 분석
4. 세종대왕형 - 소통과 배려
5. 피카소형 - 예술적 감성
6. 운동주형 - 실천과 행동력
```

### 🔗 7. User 테이블에 추가할 관계들
```
기존 User 테이블에 추가:
- self_type_explorations: 자기유형탐구 결과들
- career_personality_results: 진로성격 결과들
- competency_results: 역량유형 결과들
- personality_type_results: 성격유형 결과들
- learning_style_results: 학습유형 결과들
```

## 다음 단계

1. ✅ Prisma Schema 작성 완료
2. Migration 생성 및 실행
3. Seed 데이터 준비
4. API 엔드포인트 구현