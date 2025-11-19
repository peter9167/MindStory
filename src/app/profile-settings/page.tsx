'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  User, 
  School, 
  MapPin, 
  Phone,
  Save,
  ArrowLeft,
  Loader2
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { toast } from 'sonner';

interface ProfileFormData {
  name: string;
  school: string;
  grade: string;
  address: string;
  phoneNumber: string;
  userType: 'general' | 'camp';
}

export default function ProfileSettings() {
  const { user, isAuthenticated, isLoading: authLoading, updateUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<ProfileFormData>({
    name: '',
    school: '',
    grade: '',
    address: '',
    phoneNumber: '',
    userType: 'general'
  });

  // 사용자 데이터로 폼 초기화
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        school: user.school || '',
        grade: user.grade || '',
        address: user.address || '',
        phoneNumber: user.phoneNumber || '',
        userType: user.userType || 'general'
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
      const response = await fetch(`${apiUrl}/api/users/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || '프로필 업데이트에 실패했습니다.');
      }

      const updatedUser = await response.json();
      updateUser(updatedUser);
      toast.success('프로필이 성공적으로 업데이트되었습니다!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '프로필 업데이트에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: keyof ProfileFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin mb-4" style={{ color: '#16a34a' }} />
        <p className="text-gray-600 text-center">사용자 정보를 확인하고 있습니다...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8 pb-16">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">로그인이 필요합니다</h1>
          <p className="text-gray-600 mb-6">프로필 설정을 이용하려면 로그인해주세요.</p>
          <Link href="/login">
            <Button>로그인하기</Button>
          </Link>
          </div>
        </div>
      </div>
    );
  }

  // 프로필 완료 여부에 따른 조건부 렌더링
  const isProfileCompleted = user.profileCompleted;
  const isMinimalEdit = isProfileCompleted && user.school && user.grade && user.address && user.phoneNumber;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 pb-16 max-w-2xl">
      {/* 헤더 */}
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <Link href="/mypage">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              마이페이지로
            </Button>
          </Link>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">프로필 설정</h1>
        <p className="text-gray-600">
          {isMinimalEdit 
            ? '기본 정보는 이미 입력되었습니다. 이름만 수정할 수 있습니다.'
            : '개인 정보를 입력하여 프로필을 완성하세요.'
          }
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>개인 정보</span>
            </div>
            <Badge variant={isProfileCompleted ? "default" : "secondary"}>
              {isProfileCompleted ? "완료" : "미완료"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* 프로필 이미지 표시 */}
          <div className="flex justify-center mb-6">
            <Image 
              src={user.profileImgUrl || '/default-avatar.svg'}
              alt="프로필 이미지"
              width={80}
              height={80}
              className="w-20 h-20 rounded-full object-cover"
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 이름 - 항상 수정 가능 */}
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center space-x-2">
                <User className="h-4 w-4" />
                <span>이름</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="이름을 입력하세요"
                className="text-left placeholder:text-gray-500 focus-visible:ring-0"
                required
              />
            </div>

            {/* 최소 편집 모드가 아닌 경우에만 나머지 필드들 표시 */}
            {!isMinimalEdit && (
              <>
                {/* 학교명 */}
                <div className="space-y-2">
                  <Label htmlFor="school" className="flex items-center space-x-2">
                    <School className="h-4 w-4" />
                    <span>학교명</span>
                  </Label>
                  <Input
                    id="school"
                    type="text"
                    value={formData.school}
                    onChange={(e) => handleChange('school', e.target.value)}
                    placeholder="학교명을 입력하세요"
                    className="text-left placeholder:text-gray-500 focus-visible:ring-0"
                    required
                  />
                </div>

                {/* 학년 */}
                <div className="space-y-2">
                  <Label htmlFor="grade">학년</Label>
                  <Select
                    value={formData.grade}
                    onValueChange={(value) => handleChange('grade', value)}
                  >
                    <SelectTrigger className="!w-full border-gray-700 !justify-start !text-left data-[placeholder]:text-gray-500 focus-visible:ring-0 [&>span]:!text-left [&>span]:!justify-start">
                      <SelectValue placeholder="학년을 선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="초등학교 1학년">초등학교 1학년</SelectItem>
                      <SelectItem value="초등학교 2학년">초등학교 2학년</SelectItem>
                      <SelectItem value="초등학교 3학년">초등학교 3학년</SelectItem>
                      <SelectItem value="초등학교 4학년">초등학교 4학년</SelectItem>
                      <SelectItem value="초등학교 5학년">초등학교 5학년</SelectItem>
                      <SelectItem value="초등학교 6학년">초등학교 6학년</SelectItem>
                      <SelectItem value="중학교 1학년">중학교 1학년</SelectItem>
                      <SelectItem value="중학교 2학년">중학교 2학년</SelectItem>
                      <SelectItem value="중학교 3학년">중학교 3학년</SelectItem>
                      <SelectItem value="고등학교 1학년">고등학교 1학년</SelectItem>
                      <SelectItem value="고등학교 2학년">고등학교 2학년</SelectItem>
                      <SelectItem value="고등학교 3학년">고등학교 3학년</SelectItem>
                      <SelectItem value="대학교 1학년">대학교 1학년</SelectItem>
                      <SelectItem value="대학교 2학년">대학교 2학년</SelectItem>
                      <SelectItem value="대학교 3학년">대학교 3학년</SelectItem>
                      <SelectItem value="대학교 4학년">대학교 4학년</SelectItem>
                      <SelectItem value="기타">기타</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 주소 */}
                <div className="space-y-2">
                  <Label htmlFor="address" className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4" />
                    <span>주소</span>
                  </Label>
                  <Input
                    id="address"
                    type="text"
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    placeholder="주소를 입력하세요"
                    className="text-left placeholder:text-gray-500 focus-visible:ring-0"
                    required
                  />
                </div>

                {/* 전화번호 */}
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber" className="flex items-center space-x-2">
                    <Phone className="h-4 w-4" />
                    <span>전화번호</span>
                  </Label>
                  <Input
                    id="phoneNumber"
                    type="tel"
                    value={formData.phoneNumber}
                    onChange={(e) => handleChange('phoneNumber', e.target.value)}
                    placeholder="전화번호를 입력하세요"
                    className="text-left placeholder:text-gray-500 focus-visible:ring-0"
                    required
                  />
                </div>

                {/* 사용자 타입 */}
                <div className="space-y-2">
                  <Label htmlFor="userType">사용자 타입</Label>
                  <Select
                    value={formData.userType}
                    onValueChange={(value: 'general' | 'camp') => handleChange('userType', value)}
                  >
                    <SelectTrigger className="!w-full border-gray-700 !justify-start !text-left data-[placeholder]:text-gray-500 focus-visible:ring-0 [&>span]:!text-left [&>span]:!justify-start">
                      <SelectValue placeholder="사용자 타입을 선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">일반 유저</SelectItem>
                      <SelectItem value="camp">Camp 유저</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* 최소 편집 모드인 경우 기존 정보 표시 */}
            {isMinimalEdit && (
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-3">기존 정보</h3>
                <div className="grid gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">학교명:</span>
                    <span className="text-sm font-medium">{user.school}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">학년:</span>
                    <span className="text-sm font-medium">{user.grade}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">주소:</span>
                    <span className="text-sm font-medium">{user.address}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">전화번호:</span>
                    <span className="text-sm font-medium">{user.phoneNumber}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">사용자 타입:</span>
                    <Badge variant="secondary">
                      {user.userType === 'camp' ? 'Camp 유저' : '일반 유저'}
                    </Badge>
                  </div>
                </div>
              </div>
            )}

            {/* 저장 버튼 */}
            <Button 
              type="submit" 
              className="w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  저장 중...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  프로필 저장
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}