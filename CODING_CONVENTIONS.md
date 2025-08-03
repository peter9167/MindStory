# 코딩 컨벤션 가이드

## 📁 파일 및 폴더 명명 규칙

### 폴더명
- **kebab-case** 사용: `user-profile`, `auth-components`
- 기능별 분류: `components/`, `hooks/`, `lib/`, `types/`

### 파일명
- **컴포넌트**: PascalCase + `.tsx`: `UserProfile.tsx`, `LoginForm.tsx`
- **Hook**: camelCase + `use` 접두사: `useAuth.ts`, `useLocalStorage.ts`
- **유틸리티**: camelCase: `formatDate.ts`, `apiClient.ts`
- **타입**: PascalCase: `User.ts`, `ApiResponse.ts`

## 🎯 컴포넌트 작성 규칙

### 1. 컴포넌트 구조
```tsx
// 1. 외부 라이브러리 import
import React from 'react';
import { useState } from 'react';

// 2. 내부 컴포넌트 import
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// 3. 타입 import
import type { User } from '@/types/User';

// 4. 타입 정의
interface Props {
  user: User;
  onSubmit: (data: FormData) => void;
}

// 5. 컴포넌트 정의
export default function UserProfile({ user, onSubmit }: Props) {
  // hooks
  const [isLoading, setIsLoading] = useState(false);
  
  // handlers
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // 로직
  };
  
  // render
  return (
    <div className="space-y-4">
      {/* JSX */}
    </div>
  );
}
```

### 2. Props 타입 정의
```tsx
// ✅ 올바른 방법
interface ButtonProps {
  variant: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
}

// ❌ 잘못된 방법
function Button(props: any) {
  // ...
}
```

## 🎨 스타일링 규칙

### Tailwind CSS 클래스 순서
1. **Layout**: `flex`, `grid`, `block`, `relative`
2. **Positioning**: `absolute`, `top-0`, `left-0`
3. **Box Model**: `w-full`, `h-screen`, `p-4`, `m-2`
4. **Typography**: `text-xl`, `font-bold`, `text-center`
5. **Visual**: `bg-blue-500`, `border`, `rounded`
6. **Interactive**: `hover:`, `focus:`, `active:`

```tsx
// ✅ 올바른 클래스 순서
<div className="flex items-center justify-between w-full h-16 px-4 bg-white border-b hover:bg-gray-50">
  Content
</div>
```

### 반응형 디자인
```tsx
// ✅ 모바일 우선 접근법
<div className="w-full md:w-1/2 lg:w-1/3 xl:w-1/4">
  Responsive content
</div>
```

## 🔧 Hook 작성 규칙

### 1. 커스텀 Hook 구조
```tsx
// hooks/useAuth.ts
import { useState, useEffect } from 'react';
import type { User } from '@/types/User';

interface UseAuthReturn {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // ... 로직
  
  return {
    user,
    isLoading,
    login,
    logout,
  };
}
```

### 2. Hook 네이밍
- `use` 접두사 필수
- 기능을 명확히 표현: `useAuth`, `useLocalStorage`, `useApi`

## 📝 타입 정의 규칙

### 1. Interface vs Type
```tsx
// ✅ Interface 사용 (확장 가능)
interface User {
  id: string;
  name: string;
  email: string;
}

interface AdminUser extends User {
  permissions: string[];
}

// ✅ Type 사용 (유니온, 튜플 등)
type Status = 'pending' | 'approved' | 'rejected';
type Point = [number, number];
```

### 2. API 응답 타입
```tsx
// types/api.ts
interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}
```

## 🚀 성능 최적화 규칙

### 1. React.memo 사용
```tsx
// ✅ 순수 컴포넌트에 memo 적용
export default React.memo(function UserCard({ user }: Props) {
  return <div>{user.name}</div>;
});
```

### 2. useCallback과 useMemo
```tsx
function UserList({ users, filter }: Props) {
  // ✅ 의존성이 변경될 때만 재계산
  const filteredUsers = useMemo(() => {
    return users.filter(user => user.name.includes(filter));
  }, [users, filter]);
  
  // ✅ 참조 안정성 보장
  const handleUserSelect = useCallback((userId: string) => {
    onUserSelect(userId);
  }, [onUserSelect]);
  
  return (
    <div>
      {filteredUsers.map(user => (
        <UserCard key={user.id} user={user} onSelect={handleUserSelect} />
      ))}
    </div>
  );
}
```

## 🛡️ 에러 처리 규칙

### 1. Error Boundary
```tsx
// components/ErrorBoundary.tsx
export default function ErrorBoundary({ children }: Props) {
  // Error boundary 로직
}
```

### 2. API 에러 처리
```tsx
// lib/apiClient.ts
export async function apiCall<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }
    
    return response.json();
  } catch (error) {
    console.error('API 호출 실패:', error);
    throw error;
  }
}
```

## 📚 주석 및 문서화

### 1. JSDoc 사용
```tsx
/**
 * 사용자 프로필 컴포넌트
 * @param user - 사용자 정보 객체
 * @param onEdit - 편집 버튼 클릭 핸들러
 */
export default function UserProfile({ user, onEdit }: Props) {
  // ...
}
```

### 2. 복잡한 로직 주석
```tsx
// 사용자 권한에 따른 메뉴 필터링
// 관리자는 모든 메뉴, 일반 사용자는 제한된 메뉴만 표시
const visibleMenus = useMemo(() => {
  if (user.role === 'admin') {
    return allMenus;
  }
  return allMenus.filter(menu => menu.userAccess);
}, [user.role, allMenus]);
```

## 🔒 보안 규칙

### 1. XSS 방지
```tsx
// ✅ 안전한 HTML 렌더링
<div dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />

// ❌ 위험한 HTML 렌더링
<div dangerouslySetInnerHTML={{ __html: userInput }} />
```

### 2. 환경 변수 사용
```tsx
// ✅ 공개 변수만 클라이언트에서 접근
const API_URL = process.env.NEXT_PUBLIC_API_URL;

// ❌ 비밀 키는 서버 사이드에서만
const SECRET_KEY = process.env.SECRET_KEY; // 클라이언트에서 접근 불가
```

## 📋 커밋 메시지 규칙

```
feat: 새로운 기능 추가
fix: 버그 수정
docs: 문서 수정
style: 코드 스타일 변경 (기능 변경 없음)
refactor: 코드 리팩토링
test: 테스트 추가/수정
chore: 빌드 관련 파일 수정

예시:
feat: 사용자 로그인 기능 구현
fix: 프로필 이미지 업로드 버그 수정
docs: API 문서 업데이트
```

## ✅ 체크리스트

### PR 제출 전 확인사항
- [ ] ESLint 오류 없음 (`npm run lint`)
- [ ] TypeScript 오류 없음 (`npm run type-check`)
- [ ] 포맷팅 적용 (`npm run format`)
- [ ] 빌드 성공 (`npm run build`)
- [ ] 반응형 디자인 확인
- [ ] 접근성 고려사항 확인
- [ ] 보안 취약점 검토