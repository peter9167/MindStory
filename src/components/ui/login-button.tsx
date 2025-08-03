'use client';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { User, LogOut } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

export function LoginButton() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="w-20 h-9 bg-gray-200 animate-pulse rounded-md" />
    );
  }

  if (isAuthenticated && user) {
    return (
      <div className="flex items-center space-x-2">
        {/* 사용자 정보 */}
        <div className="hidden sm:flex items-center space-x-2">
          <Image 
            src={user.profileImgUrl || '/default-avatar.svg'}
            alt="프로필"
            width={32}
            height={32}
            className="w-8 h-8 rounded-full object-cover"
          />
          <span className="text-sm font-medium text-gray-700">{user.name}님</span>
        </div>
        
        {/* 로그아웃 버튼 */}
        <Button
          variant="outline"
          size="sm"
          onClick={logout}
          className="flex items-center space-x-1"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">로그아웃</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2">
      <Link href="/login">
        <Button variant="outline" size="sm" className="flex items-center space-x-1">
          <User className="h-4 w-4" />
          <span>로그인</span>
        </Button>
      </Link>
    </div>
  );
}