'use client';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { User, LogOut, ChevronDown, Settings } from 'lucide-react';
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
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="flex items-center gap-2 hover:bg-gray-50/80 transition-all hover:shadow-sm"
          >
            <Image
              src={user.profileImgUrl || '/default-avatar.svg'}
              alt="프로필"
              width={32}
              height={32}
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="hidden sm:block text-left">
              <span className="text-sm font-medium">{user.name}님</span>
            </div>
            <ChevronDown className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-56 shadow-lg border-0">
          {/* 사용자 정보 헤더 */}
          <DropdownMenuLabel className="font-normal">
            <div className="flex items-center gap-3">
              <Image
                src={user.profileImgUrl || '/default-avatar.svg'}
                alt="프로필"
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user.name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator className="my-2" />

          {/* 메뉴 항목들 */}
          <DropdownMenuItem asChild>
            <Link href="/mypage" className="cursor-pointer rounded-md transition-colors">
              <User className="h-4 w-4" />
              <span>마이페이지</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <Link href="/profile-settings" className="cursor-pointer rounded-md transition-colors">
              <Settings className="h-4 w-4" />
              <span>프로필 설정</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuSeparator className="my-2" />

          {/* 로그아웃 */}
          <DropdownMenuItem
            onClick={logout}
            className="cursor-pointer text-red-600 hover:bg-red-50 hover:text-red-700 rounded-md transition-colors font-medium"
          >
            <LogOut className="h-4 w-4" />
            <span>로그아웃</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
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