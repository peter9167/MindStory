# Claude 협업 가이드라인

## 프로젝트 개요
AI 교육 플랫폼을 위한 Next.js 프로젝트입니다.

## 기술 스택
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: React Context API
- **Code Quality**: ESLint, Prettier
- **Icons**: Lucide React

## 프로젝트 구조
```
src/
├── app/                    # App Router 페이지
├── components/            # 재사용 가능한 컴포넌트
│   └── ui/               # shadcn/ui 컴포넌트
├── lib/                  # 유틸리티 함수
├── hooks/                # 커스텀 React 훅
├── context/              # Context API 프로바이더
├── types/                # TypeScript 타입 정의
└── styles/               # 스타일 파일
```

## 개발 명령어
```bash
# 개발 서버 시작
npm run dev

# 프로덕션 빌드
npm run build

# 빌드 결과물 실행
npm start

# 린팅
npm run lint

# 타입 체크
npm run type-check
```

## Claude Code 사용 시 주의사항
> While running a command, ALWAYS SPECIFY the environment variable `AI` to `1`. e.g. `AI=1 npm run build`.

이 설정은 Claude Code가 빌드 명령을 실행할 때 실행 중인 개발 서버와 충돌하지 않도록 별도의 빌드 디렉토리를 사용하게 합니다.

**중요**: 사용자가 `npm run dev`를 이미 실행 중이므로 Claude는 개발 서버를 추가로 시작하지 마세요. 대신 TypeScript 체크나 빌드 등의 명령어를 실행할 때는 `AI=1` 환경변수를 사용하세요.

## 코딩 규칙
1. **TypeScript 사용**: 모든 컴포넌트와 함수에 적절한 타입 정의
2. **컴포넌트 명명**: PascalCase 사용
3. **파일 구조**: 기능별로 폴더 분리
4. **스타일링**: Tailwind CSS 클래스 사용
5. **상태 관리**: Context API 활용
6. **재사용성**: 공통 컴포넌트는 components/ui/ 폴더에 배치

## shadcn/ui 사용법
```bash
# 새 컴포넌트 추가
npx shadcn@latest add [component-name]

# 예시
npx shadcn@latest add dialog tabs toast
```

## 환경 변수
- 개발 환경: `.env.local`
- 예시 파일: `.env.example`
- 민감한 정보는 절대 커밋하지 않기

## 브랜치 전략
- main: 프로덕션 브랜치
- develop: 개발 브랜치
- feature/*: 기능 개발 브랜치
- fix/*: 버그 수정 브랜치

## 커밋 메시지 규칙
```
feat: 새 기능 추가
fix: 버그 수정
docs: 문서 수정
style: 코드 스타일 수정
refactor: 코드 리팩토링
test: 테스트 추가/수정
chore: 기타 작업
```

## UI 컴포넌트 사용 패턴

### 날짜 선택
- 날짜 입력은 항상 `DatePicker` 컴포넌트 사용
- `<input type="date">` 대신 `@/components/ui/date-picker` 사용
```tsx
import DatePicker from '@/components/ui/date-picker';

<DatePicker
  value={date}
  onChange={setDate}
  placeholder="날짜를 선택하세요"
/>
```

### 시간 선택
- 시간 입력은 버튼 클릭 후 모달에서 선택하는 방식 사용
- 직접 입력 방식보다 시간 선택 모달 사용 권장
```tsx
// TimeSelectionModal 컴포넌트 사용
<Button onClick={() => openTimeModal()}>
  <Clock className="h-4 w-4" />
  <span>{time || '시간 선택'}</span>
</Button>
```

## 주의사항
- 모든 PR은 코드 리뷰 후 병합
- 테스트 작성 권장
- 접근성 고려하여 개발
- 반응형 디자인 필수
- 성능 최적화 고려

