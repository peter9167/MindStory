# 시간관리 데이터베이스 스키마 설계

## 📋 **개요**
시간관리 페이지에서 사용되는 데이터 구조를 위한 데이터베이스 스키마입니다.

## 🎯 **주요 엔티티 분석**

### 1. **StudySubjects (학습 현황)**
- 사용자의 과목별 학습 계획 및 현황 관리
- `src/components/time-management/TimeManagement.tsx`의 `StudyStatus` 인터페이스 기반

### 2. **WeeklySchedules (주간 일정)**
- 고정된 주간 시간표 관리
- `src/types/schedule.ts`의 `WeeklySchedule` 인터페이스 기반

### 3. **TimeSlots (시간 슬롯)**
- 개별 시간대별 활동 관리
- `src/types/schedule.ts`의 `TimeSlot` 인터페이스 기반

### 4. **MonthlyPlans (월간 계획)**
- 월별 학습 계획 및 이벤트 관리
- `src/components/self-observation/MonthlyPlanning.tsx`의 `MonthlyPlanEvent` 기반

### 5. **DailyStudyPlans (일일 학습 계획)**
- 일일 학습 계획 세부 사항
- `MonthlyPlanEvent`의 `dailyPlan` 속성 기반

## 📊 **테이블 관계도**

```
[Users] ──┬──< [StudySubjects] (과목별 학습 현황)
          ├──< [WeeklySchedules] (주간 일정표)
          │    └──< [TimeSlots] (시간 슬롯들)
          ├──< [MonthlyPlans] (월간 계획 이벤트)
          │    └──< [DailyStudyPlans] (일일 학습 계획)
          └──< [WeeklyPlanRows] (주간 계획 테이블)
```

## 🏗️ **상세 테이블 구조**

### 1. `study_subjects` - 학습 현황 관리
```prisma
model StudySubject {
  id            String   @id @default(uuid()) @db.Uuid
  userId        String   @map("user_id") @db.Uuid
  subject       String   @db.VarChar(100)        // 과목명
  textbook      String   @db.VarChar(200)        // 교재명(출판사)
  purpose       String   @db.Text                // 학습 목적
  priority      Priority @default(MEDIUM)        // 우선순위
  weeklyHours   Int      @default(0) @map("weekly_hours")  // 주간 평균 시간
  period        String   @db.VarChar(100)        // 학습 기간
  rolePerformance String @db.VarChar(50) @map("role_performance") // 역할 수행 상태
  createdAt     DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt     DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("study_subjects")
}

enum Priority {
  HIGH   @map("높음")
  MEDIUM @map("보통") 
  LOW    @map("낮음")
}
```

### 2. `weekly_schedules` - 주간 일정표
```prisma
model WeeklySchedule {
  id        String   @id @default(uuid()) @db.Uuid
  userId    String   @map("user_id") @db.Uuid
  name      String   @db.VarChar(100)       // 일정표 이름
  startDate DateTime @map("start_date") @db.Date
  endDate   DateTime @map("end_date") @db.Date
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  timeSlots TimeSlot[]

  @@map("weekly_schedules")
}
```

### 3. `time_slots` - 시간 슬롯
```prisma
model TimeSlot {
  id               String          @id @default(uuid()) @db.Uuid
  weeklyScheduleId String          @map("weekly_schedule_id") @db.Uuid
  day              DayOfWeek       // 요일
  startTime        String          @map("start_time") @db.VarChar(10)  // "09:00"
  endTime          String          @map("end_time") @db.VarChar(10)    // "10:00"
  activity         String          @db.VarChar(100)  // 활동명
  category         ActivityCategory @default(STUDY)   // 활동 카테고리
  color            String?         @db.VarChar(10)   // 색상 (#3b82f6)
  description      String?         @db.Text          // 설명
  createdAt        DateTime        @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime        @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  weeklySchedule WeeklySchedule @relation(fields: [weeklyScheduleId], references: [id], onDelete: Cascade)

  @@map("time_slots")
}

enum DayOfWeek {
  MONDAY    @map("monday")
  TUESDAY   @map("tuesday")
  WEDNESDAY @map("wednesday")
  THURSDAY  @map("thursday")
  FRIDAY    @map("friday")
  SATURDAY  @map("saturday")
  SUNDAY    @map("sunday")
}

enum ActivityCategory {
  STUDY      @map("study")
  WORK       @map("work")
  EXERCISE   @map("exercise")
  MEAL       @map("meal")
  REST       @map("rest")
  HOBBY      @map("hobby")
  SOCIAL     @map("social")
  SELF_CARE  @map("self-care")
  OTHER      @map("other")
}
```

### 4. `monthly_plans` - 월간 계획
```prisma
model MonthlyPlan {
  id              String   @id @default(uuid()) @db.Uuid
  userId          String   @map("user_id") @db.Uuid
  title           String   @db.VarChar(200)
  date            DateTime @db.Date          // 계획 날짜
  description     String?  @db.Text
  backgroundColor String?  @map("background_color") @db.VarChar(10)
  borderColor     String?  @map("border_color") @db.VarChar(10)
  createdAt       DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt       DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  user            User              @relation(fields: [userId], references: [id], onDelete: Cascade)
  dailyStudyPlan  DailyStudyPlan?

  @@map("monthly_plans")
}
```

### 5. `daily_study_plans` - 일일 학습 계획
```prisma
model DailyStudyPlan {
  id             String   @id @default(uuid()) @db.Uuid
  monthlyPlanId  String   @unique @map("monthly_plan_id") @db.Uuid
  meta           String?  @db.Text  // Meta 정보
  createdAt      DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  monthlyPlan       MonthlyPlan       @relation(fields: [monthlyPlanId], references: [id], onDelete: Cascade)
  learningAttitudes LearningAttitude[]
  subjectContents   SubjectContent[]

  @@map("daily_study_plans")
}
```

### 6. `learning_attitudes` - 학습 태도
```prisma
model LearningAttitude {
  id                String   @id @default(uuid()) @db.Uuid
  dailyStudyPlanId  String   @map("daily_study_plan_id") @db.Uuid
  type              AttitudeType  // 학습 태도 유형
  isChecked         Boolean  @default(false) @map("is_checked")
  startTime         String?  @map("start_time") @db.VarChar(10)
  endTime           String?  @map("end_time") @db.VarChar(10)
  createdAt         DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt         DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  dailyStudyPlan DailyStudyPlan @relation(fields: [dailyStudyPlanId], references: [id], onDelete: Cascade)

  @@map("learning_attitudes")
}

enum AttitudeType {
  PREVIEW     @map("preview")     // 예습
  NOTE        @map("note")        // 필기
  REVIEW      @map("review")      // 복습
  UNDERSTAND  @map("understand")  // 이해
  REMEMBER    @map("remember")    // 기억
  MEDIA       @map("media")       // 미디어
}
```

### 7. `subject_contents` - 과목별 학습 내용
```prisma
model SubjectContent {
  id               String   @id @default(uuid()) @db.Uuid
  dailyStudyPlanId String   @map("daily_study_plan_id") @db.Uuid
  subject          String   @db.VarChar(100)  // 과목명
  content          String   @db.Text          // 학습 내용
  createdAt        DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  dailyStudyPlan DailyStudyPlan @relation(fields: [dailyStudyPlanId], references: [id], onDelete: Cascade)

  @@map("subject_contents")
}
```

### 8. `weekly_plan_rows` - 주간 계획 테이블 뷰
```prisma
model WeeklyPlanRow {
  id           String   @id @default(uuid()) @db.Uuid
  userId       String   @map("user_id") @db.Uuid
  weekLabel    String   @map("week_label") @db.VarChar(20)  // "1주차", "2주차"
  startDate    DateTime? @map("start_date") @db.Date
  endDate      DateTime? @map("end_date") @db.Date
  monday       String   @default("") @db.Text
  tuesday      String   @default("") @db.Text
  wednesday    String   @default("") @db.Text
  thursday     String   @default("") @db.Text
  friday       String   @default("") @db.Text
  saturday     String   @default("") @db.Text
  sunday       String   @default("") @db.Text
  
  // 완료 상태
  mondayCompleted    Boolean @default(false) @map("monday_completed")
  tuesdayCompleted   Boolean @default(false) @map("tuesday_completed")
  wednesdayCompleted Boolean @default(false) @map("wednesday_completed")
  thursdayCompleted  Boolean @default(false) @map("thursday_completed")
  fridayCompleted    Boolean @default(false) @map("friday_completed")
  saturdayCompleted  Boolean @default(false) @map("saturday_completed")
  sundayCompleted    Boolean @default(false) @map("sunday_completed")
  
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // 관계
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("weekly_plan_rows")
}
```

## 🔄 **User 모델 관계 추가**

기존 User 모델에 추가될 관계:

```prisma
model User {
  // ... 기존 필드들 ...
  
  // 시간관리 관계 추가
  studySubjects    StudySubject[]
  weeklySchedules  WeeklySchedule[]
  monthlyPlans     MonthlyPlan[]
  weeklyPlanRows   WeeklyPlanRow[]
}
```

## 📈 **주요 특징**

1. **사용자별 격리**: 모든 시간관리 데이터는 userId로 분리
2. **유연한 구조**: JSON 대신 정규화된 테이블로 확장성 확보
3. **CASCADE DELETE**: 사용자 삭제 시 관련 데이터 자동 정리
4. **타입 안전성**: Enum 사용으로 데이터 무결성 보장
5. **인덱싱 최적화**: 자주 조회되는 필드들에 인덱스 설정

## 🚀 **API 엔드포인트 계획**

```
# 학습 현황 관리
GET    /api/time-management/study-subjects
POST   /api/time-management/study-subjects
PUT    /api/time-management/study-subjects/[id]
DELETE /api/time-management/study-subjects/[id]

# 주간 일정 관리  
GET    /api/time-management/weekly-schedules
POST   /api/time-management/weekly-schedules
PUT    /api/time-management/weekly-schedules/[id]
DELETE /api/time-management/weekly-schedules/[id]

# 월간 계획 관리
GET    /api/time-management/monthly-plans
POST   /api/time-management/monthly-plans
PUT    /api/time-management/monthly-plans/[id]
DELETE /api/time-management/monthly-plans/[id]

# 일일 학습 계획
GET    /api/time-management/daily-study-plans/[monthlyPlanId]
POST   /api/time-management/daily-study-plans
PUT    /api/time-management/daily-study-plans/[id]
```