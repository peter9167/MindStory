# MindStory 데이터베이스 구조 - 슈도코드

## 🎯 전체 시스템 아키텍처

```
MindStory AI 교육 플랫폼
├── 사용자 관리 시스템 (OAuth 인증)
├── 자기유형탐구 시스템
│   └── 진로성격 평가 (Holland RIASEC)
└── 데이터 분석 및 AI 추천 시스템
```

## 📊 테이블 관계도 (ER Diagram - Pseudo Code)

```
[Users] ──┬──< [RefreshTokens]
          ├──< [SelfTypeExplorations]
          └──< [CareerPersonalityResults]
              ├──< [CareerPersonalityResultDetails]
              └──< [CareerPersonalityResponses]
                  └──> [CareerPersonalityQuestions]

[HollandCodeMaster] (독립 마스터 테이블)
```

---

## 🏗️ 테이블 구조 상세

### 1. 사용자 관리 시스템

#### `users` 테이블 - 메인 사용자 정보
```sql
-- 의사코드: 사용자 테이블
CREATE TABLE users (
    id: UUID PRIMARY KEY,
    email: VARCHAR(255) UNIQUE,
    name: VARCHAR(100),
    profile_img_url: VARCHAR(500) OPTIONAL,
    school: VARCHAR(100) OPTIONAL,
    grade: VARCHAR(50) OPTIONAL,
    address: VARCHAR(255) OPTIONAL,
    phone_number: VARCHAR(20) OPTIONAL,
    oauth_provider: ENUM(google, kakao, naver),
    oauth_id: VARCHAR(255),
    user_type: ENUM(general, camp) OPTIONAL,
    profile_completed: BOOLEAN DEFAULT false,
    created_at: TIMESTAMPTZ,
    updated_at: TIMESTAMPTZ,
    
    UNIQUE(oauth_provider, oauth_id),
    INDEX(email),
    INDEX(oauth_provider, oauth_id)
)
```

#### `refresh_tokens` 테이블 - JWT 토큰 관리
```sql
-- 의사코드: 리프레시 토큰 테이블
CREATE TABLE refresh_tokens (
    id: UUID PRIMARY KEY,
    user_id: UUID → users(id) CASCADE DELETE,
    token: TEXT UNIQUE,
    expires_at: TIMESTAMPTZ,
    created_at: TIMESTAMPTZ,
    
    INDEX(user_id),
    INDEX(token)
)
```

---

### 2. 자기유형탐구 통합 시스템

#### `self_type_explorations` 테이블 - 사용자별 통합 탐구 결과
```sql
-- 의사코드: 자기유형탐구 통합 테이블
CREATE TABLE self_type_explorations (
    id: BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id: UUID UNIQUE → users(id) CASCADE DELETE,
    career_personality_result_id: BIGINT OPTIONAL → career_personality_results(id),
    is_career_personality_completed: BOOLEAN DEFAULT false,
    overall_summary: TEXT OPTIONAL,           -- AI 생성 종합 분석
    recommended_careers: TEXT OPTIONAL,       -- 추천 진로 목록
    development_suggestions: TEXT OPTIONAL,   -- 개발 제안사항
    created_at: TIMESTAMPTZ,
    updated_at: TIMESTAMPTZ
)

-- 비즈니스 로직 (의사코드):
FUNCTION create_user_exploration(user_id) {
    IF NOT EXISTS exploration FOR user_id {
        INSERT INTO self_type_explorations (user_id)
    }
}
```

---

### 3. Holland RIASEC 진로성격 평가 시스템

#### `holland_code_master` 테이블 - Holland 유형 마스터 데이터
```sql
-- 의사코드: Holland Code 마스터 데이터
CREATE TABLE holland_code_master (
    code: CHAR(1) PRIMARY KEY,    -- R, I, A, S, E, C
    name_kr: VARCHAR(50),         -- 현실형, 탐구형, 예술형, 사회형, 진취형, 관습형
    name_en: VARCHAR(50),         -- Realistic, Investigative, Artistic, Social, Enterprising, Conventional
    description: TEXT,            -- 유형별 상세 설명
    characteristics: TEXT         -- 주요 특성 (쉼표 구분)
)

-- 기본 데이터:
HOLLAND_TYPES = {
    R: { name: "현실형", characteristics: "우직함, 솔직함, 검소함, 지구력, 소박함, 고집" },
    I: { name: "탐구형", characteristics: "탐구적, 논리적, 분석적, 지적, 비판적, 합리적, 정확함, 지적 호기심" },
    A: { name: "예술형", characteristics: "예술적, 직관적, 창의적, 표현적, 독창적, 개방적" },
    S: { name: "사회형", characteristics: "사교적, 봉사적, 친절함, 이해심, 협동적, 관대함, 감정이입" },
    E: { name: "진취형", characteristics: "야심적, 외향적, 낙관적, 자신감, 열정적, 설득력, 모험적, 통솔력" },
    C: { name: "관습형", characteristics: "체계적, 정확함, 신중함, 책임감, 성실함, 보수적, 안정 추구" }
}
```

#### `career_personality_questions` 테이블 - 평가 문항
```sql
-- 의사코드: 진로성격 질문 테이블
CREATE TABLE career_personality_questions (
    id: BIGINT PRIMARY KEY AUTO_INCREMENT,
    question_text: TEXT,
    question_type: ENUM(personality, ability),  -- 성격/능력 구분
    holland_code: ENUM(R, I, A, S, E, C),      -- 해당 Holland 유형
    correct_score: INT DEFAULT 1,              -- 긍정 응답 점수
    incorrect_score: INT DEFAULT 0,            -- 부정 응답 점수
    is_active: BOOLEAN DEFAULT true,           -- 활성화 여부
    created_at: TIMESTAMPTZ
)

-- 예시 질문 데이터:
SAMPLE_QUESTIONS = [
    { text: "기계나 도구를 다루는 일을 좋아한다", type: "personality", code: "R" },
    { text: "복잡한 문제를 논리적으로 분석하는 것을 즐긴다", type: "personality", code: "I" },
    { text: "예술 작품을 창작하는 활동에 흥미가 있다", type: "personality", code: "A" }
]
```

#### `career_personality_results` 테이블 - 평가 결과
```sql
-- 의사코드: 진로성격 결과 테이블
CREATE TABLE career_personality_results (
    id: BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id: UUID → users(id) CASCADE DELETE,
    recommended_career_code: VARCHAR(10) OPTIONAL,  -- 예: "AES", "RIA"
    summary: TEXT OPTIONAL,                         -- AI 생성 분석 요약
    created_at: TIMESTAMPTZ,
    updated_at: TIMESTAMPTZ
)

-- 비즈니스 로직:
FUNCTION generate_career_code(scores) {
    sorted_scores = SORT_DESC(scores BY total_score)
    top_three = GET_TOP_3(sorted_scores)
    RETURN CONCATENATE(top_three.codes)  -- 예: "AES"
}
```

#### `career_personality_result_details` 테이블 - Holland 유형별 상세 점수
```sql
-- 의사코드: 진로성격 상세 점수 테이블
CREATE TABLE career_personality_result_details (
    id: BIGINT PRIMARY KEY AUTO_INCREMENT,
    result_id: BIGINT → career_personality_results(id) CASCADE DELETE,
    
    -- R (현실형) 점수
    r_personality_score: INT DEFAULT 0,  -- 성격 점수 (0-5)
    r_ability_score: INT DEFAULT 0,      -- 능력 점수 (0-5)
    r_total_score: INT DEFAULT 0,        -- 총점 (0-10)
    
    -- I (탐구형) 점수
    i_personality_score: INT DEFAULT 0,
    i_ability_score: INT DEFAULT 0,
    i_total_score: INT DEFAULT 0,
    
    -- A (예술형) 점수
    a_personality_score: INT DEFAULT 0,
    a_ability_score: INT DEFAULT 0,
    a_total_score: INT DEFAULT 0,
    
    -- S (사회형) 점수
    s_personality_score: INT DEFAULT 0,
    s_ability_score: INT DEFAULT 0,
    s_total_score: INT DEFAULT 0,
    
    -- E (진취형) 점수
    e_personality_score: INT DEFAULT 0,
    e_ability_score: INT DEFAULT 0,
    e_total_score: INT DEFAULT 0,
    
    -- C (관습형) 점수
    c_personality_score: INT DEFAULT 0,
    c_ability_score: INT DEFAULT 0,
    c_total_score: INT DEFAULT 0
)

-- 점수 계산 로직:
FUNCTION calculate_scores(responses) {
    FOR EACH holland_code IN [R, I, A, S, E, C] {
        personality_responses = FILTER(responses, type="personality", code=holland_code)
        ability_responses = FILTER(responses, type="ability", code=holland_code)
        
        personality_score = SUM(personality_responses.scores)
        ability_score = SUM(ability_responses.scores)
        total_score = personality_score + ability_score
        
        SAVE scores TO result_details
    }
}
```

#### `career_personality_responses` 테이블 - 사용자 응답
```sql
-- 의사코드: 진로성격 응답 테이블
CREATE TABLE career_personality_responses (
    id: BIGINT PRIMARY KEY AUTO_INCREMENT,
    result_id: BIGINT → career_personality_results(id) CASCADE DELETE,
    question_id: BIGINT → career_personality_questions(id),
    personality_response: BOOLEAN DEFAULT false,  -- "나의 성격과 같다"
    ability_response: BOOLEAN DEFAULT false,      -- "내가 잘하거나 잘 할 수 있다"
    created_at: TIMESTAMPTZ
)

-- 응답 처리 로직:
FUNCTION process_response(question_id, personality_choice, ability_choice) {
    question = GET_QUESTION(question_id)
    
    personality_score = personality_choice ? question.correct_score : question.incorrect_score
    ability_score = ability_choice ? question.correct_score : question.incorrect_score
    
    RETURN {
        holland_code: question.holland_code,
        question_type: question.question_type,
        personality_score: personality_score,
        ability_score: ability_score
    }
}
```

---

## 🔄 핵심 비즈니스 프로세스 (의사코드)

### 1. 사용자 등록 및 인증
```javascript
// OAuth 로그인 프로세스
FUNCTION oauth_login(provider, oauth_data) {
    user = FIND_USER_BY_OAUTH(provider, oauth_data.id)
    
    IF user NOT EXISTS {
        user = CREATE_USER({
            oauth_provider: provider,
            oauth_id: oauth_data.id,
            email: oauth_data.email,
            name: oauth_data.name,
            profile_img_url: oauth_data.picture
        })
        
        // 자기유형탐구 초기화
        CREATE_SELF_EXPLORATION(user.id)
    }
    
    tokens = GENERATE_JWT_TOKENS(user)
    SAVE_REFRESH_TOKEN(user.id, tokens.refresh_token)
    
    RETURN { user, tokens }
}
```

### 2. 진로성격 평가 프로세스
```javascript
// 평가 시작
FUNCTION start_career_personality_test(user_id) {
    result = CREATE_RESULT(user_id)
    CREATE_RESULT_DETAIL(result.id)  // 모든 점수 0으로 초기화
    
    questions = GET_ACTIVE_QUESTIONS()  // 활성화된 질문 목록
    
    RETURN { result_id: result.id, questions }
}

// 응답 저장
FUNCTION save_responses(result_id, responses) {
    FOR EACH response IN responses {
        VALIDATE_RESPONSE(response)
        SAVE_RESPONSE(result_id, response)
    }
}

// 점수 계산 및 결과 생성
FUNCTION calculate_results(result_id) {
    responses = GET_ALL_RESPONSES(result_id)
    scores = CALCULATE_HOLLAND_SCORES(responses)
    
    UPDATE_RESULT_DETAIL(result_id, scores)
    
    career_code = GENERATE_CAREER_CODE(scores)  // 상위 3개 유형
    summary = GENERATE_AI_SUMMARY(scores, responses)
    
    UPDATE_RESULT(result_id, { career_code, summary })
    
    // 통합 탐구 결과 업데이트
    UPDATE_SELF_EXPLORATION(user_id, {
        career_personality_result_id: result_id,
        is_career_personality_completed: true
    })
}
```

### 3. 결과 분석 및 추천
```javascript
// AI 기반 종합 분석
FUNCTION generate_comprehensive_analysis(user_id) {
    exploration = GET_SELF_EXPLORATION(user_id)
    career_result = GET_CAREER_PERSONALITY_RESULT(exploration.career_personality_result_id)
    
    analysis = AI_ANALYZE({
        holland_scores: career_result.details,
        user_profile: GET_USER_PROFILE(user_id),
        career_preferences: GET_USER_PREFERENCES(user_id)
    })
    
    UPDATE_SELF_EXPLORATION(user_id, {
        overall_summary: analysis.summary,
        recommended_careers: analysis.careers,
        development_suggestions: analysis.suggestions
    })
    
    RETURN analysis
}
```

---

## 🚀 API 엔드포인트 구조

### 진로성격 평가 API
```
GET    /api/career-personality/questions     // 질문 목록 조회
POST   /api/career-personality/start        // 평가 시작
POST   /api/career-personality/responses    // 응답 저장
POST   /api/career-personality/calculate    // 결과 계산
GET    /api/career-personality/results      // 결과 조회
GET    /api/career-personality/holland-codes // Holland 유형 정보
```

### 자기유형탐구 통합 API
```
GET    /api/self-exploration                // 통합 탐구 결과 조회
POST   /api/self-exploration/analyze       // AI 종합 분석
PUT    /api/self-exploration               // 탐구 결과 업데이트
```

---

## 📈 데이터 흐름 (Data Flow)

```
1. 사용자 로그인 (OAuth)
   ↓
2. 자기유형탐구 초기화
   ↓
3. 진로성격 평가 시작
   ↓
4. 질문 응답 수집
   ↓
5. Holland 점수 계산
   ↓
6. 진로 코드 생성 (상위 3개)
   ↓
7. AI 분석 요약 생성
   ↓
8. 통합 결과 업데이트
   ↓
9. 사용자에게 결과 제공
```

---

## 🔒 보안 및 제약사항

### 데이터 무결성
- 외래키 제약조건으로 참조 무결성 보장
- CASCADE DELETE로 관련 데이터 자동 정리
- 중복 방지를 위한 UNIQUE 제약조건

### 인덱스 최적화
- 자주 조회되는 컬럼에 인덱스 설정
- 복합 인덱스로 다중 조건 검색 최적화

### 데이터 타입 최적화
- UUID 사용으로 분산 시스템 호환성
- BIGINT 사용으로 대용량 데이터 대비
- TEXT 타입으로 AI 생성 콘텐츠 저장

---

## 🎯 확장 계획

### Phase 2: 추가 평가 도구
- 학습 스타일 평가
- 다중지능 평가
- 가치관 평가

### Phase 3: AI 고도화
- 개인화된 학습 경로 추천
- 실시간 진로 상담 챗봇
- 진로 트렌드 분석

### Phase 4: 소셜 기능
- 멘토-멘티 매칭
- 진로 커뮤니티
- 경험 공유 플랫폼