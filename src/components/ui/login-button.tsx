'use client';

import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { User, LogOut, ChevronDown, Settings } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useState, useRef, useEffect } from 'react';

export function LoginButton() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 드롭다운 외부 클릭 시 닫기
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (isLoading) {
    return (
      <div className="w-20 h-9 bg-gray-200 animate-pulse rounded-md" />
    );
  }

  if (isAuthenticated && user) {
    return (
      <div className="relative" ref={dropdownRef}>
        {/* 프로필 버튼 */}
        <button
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <Image 
            src={user.profileImgUrl || '/default-avatar.svg'}
            alt="프로필"
            width={32}
            height={32}
            className="w-8 h-8 rounded-full object-cover"
          />
          <div className="hidden sm:block text-left">
            <span className="text-sm font-medium text-gray-700 block">{user.name}님</span>
          </div>
          <ChevronDown 
            className={`h-4 w-4 text-gray-500 transition-transform ${
              isDropdownOpen ? 'rotate-180' : ''
            }`} 
          />
        </button>

        {/* 드롭다운 메뉴 */}
        {isDropdownOpen && (
          <div className="absolute right-0 mt-4 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
            {/* 사용자 정보 섹션 */}
            <div className="px-4 py-3 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <Image 
                  src={user.profileImgUrl || '/default-avatar.svg'}
                  alt="프로필"
                  width={40}
                  height={40}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="font-medium text-gray-900">{user.name}</p>
                  <p className="text-sm text-gray-500">{user.email}</p>
                </div>
              </div>
            </div>

            {/* 메뉴 항목들 */}
            <div className="py-2">
              <Link 
                href="/mypage"
                onClick={() => setIsDropdownOpen(false)}
                className="flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <User className="h-4 w-4" />
                <span>마이페이지</span>
              </Link>
              
              <Link 
                href="/profile-settings"
                onClick={() => setIsDropdownOpen(false)}
                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <Settings className="h-4 w-4" />
                <span>프로필 설정</span>
              </Link>
            </div>

            {/* 로그아웃 */}
            <div className="border-t border-gray-100 pt-2">
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  logout();
                }}
                className="w-full flex items-center space-x-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>로그아웃</span>
              </button>
            </div>
          </div>
        )}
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