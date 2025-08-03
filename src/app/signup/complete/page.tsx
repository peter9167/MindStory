'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, CheckCircle, User as UserIcon, School, MapPin, Phone } from 'lucide-react';
import Image from 'next/image';

interface User {
  id: string;
  email: string;
  name: string;
  profileImgUrl?: string;
  school?: string;
  grade?: string;
  address?: string;
  phoneNumber?: string;
  oauthProvider: 'google' | 'kakao' | 'naver';
  userType?: 'general' | 'camp';
  profileCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function SignupCompletePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [formData, setFormData] = useState({
    school: '',
    grade: '',
    address: '',
    phoneNumber: '',
    userType: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const checkUserStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me');
      
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
        
        // 이미 프로필이 완료된 경우 홈으로 리다이렉트
        if (userData.profileCompleted) {
          router.push('/');
          return;
        }
        
        // 기존 정보가 있으면 폼에 채움
        setFormData({
          school: userData.school || '',
          grade: userData.grade || '',
          address: userData.address || '',
          phoneNumber: userData.phoneNumber || '',
          userType: userData.userType || ''
        });
      } else {
        // 인증되지 않은 경우 로그인 페이지로
        router.push('/login');
      }
    } catch (error) {
      console.error('사용자 정보 확인 실패:', error);
      router.push('/login');
    }
  }, [router]);

  // 현재 사용자 정보 확인
  useEffect(() => {
    checkUserStatus();
  }, [checkUserStatus]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.school.trim()) {
      newErrors.school = '학교명을 입력해주세요';
    }

    if (!formData.grade.trim()) {
      newErrors.grade = '학년을 선택해주세요';
    }

    if (!formData.address.trim()) {
      newErrors.address = '주소를 입력해주세요';
    }

    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = '전화번호를 입력해주세요';
    } else if (!/^010-\d{4}-\d{4}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = '전화번호 형식이 올바르지 않습니다 (예: 010-1234-5678)';
    }

    if (!formData.userType) {
      newErrors.userType = '사용자 유형을 선택해주세요';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/users/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const updatedUser = await response.json();
        
        if (updatedUser.profileCompleted) {
          // 성공 메시지와 함께 홈으로 리다이렉트
          alert('회원가입이 완료되었습니다! MindStory에 오신 것을 환영합니다.');
          router.push('/');
        } else {
          alert('일부 정보가 누락되었습니다. 모든 필드를 입력해주세요.');
        }
      } else {
        const errorData = await response.json();
        console.error('프로필 업데이트 실패:', errorData);
        alert('프로필 업데이트에 실패했습니다. 다시 시도해주세요.');
      }
    } catch (error) {
      console.error('프로필 업데이트 오류:', error);
      alert('네트워크 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // 에러 메시지 클리어
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handlePhoneNumberChange = (value: string) => {
    // 숫자만 추출
    const numbers = value.replace(/\D/g, '');
    
    // 010-0000-0000 형식으로 포맷팅
    let formatted = numbers;
    if (numbers.length > 3) {
      formatted = `${numbers.slice(0, 3)}-${numbers.slice(3)}`;
    }
    if (numbers.length > 7) {
      formatted = `${numbers.slice(0, 3)}-${numbers.slice(3, 7)}-${numbers.slice(7, 11)}`;
    }
    
    handleInputChange('phoneNumber', formatted);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">사용자 정보를 확인하고 있습니다...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* 헤더 */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center space-x-2 mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
              <Brain className="h-7 w-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-900">MindStory</span>
          </div>
          <h1 className="text-2xl font-semibold text-gray-900 mb-2">추가 정보 입력</h1>
          <p className="text-gray-600">맞춤형 서비스 제공을 위해 몇 가지 정보가 더 필요해요</p>
        </div>

        {/* 사용자 정보 카드 */}
        <Card className="shadow-lg border-0 mb-6">
          <CardHeader className="pb-4">
            <div className="flex items-center space-x-3">
              <Image 
                src={user.profileImgUrl || '/default-avatar.svg'} 
                alt="프로필"
                width={48}
                height={48}
                className="w-12 h-12 rounded-full object-cover"
              />
              <div>
                <CardTitle className="text-lg">{user.name}님, 환영합니다!</CardTitle>
                <CardDescription>{user.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* 추가 정보 입력 폼 */}
        <Card className="shadow-lg border-0">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <UserIcon className="h-5 w-5 text-blue-600" />
              <span>추가 정보</span>
            </CardTitle>
            <CardDescription>
              모든 필드를 입력하시면 회원가입이 완료됩니다
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 학교 */}
              <div className="space-y-2">
                <Label htmlFor="school" className="flex items-center space-x-2">
                  <School className="h-4 w-4 text-gray-500" />
                  <span>학교명 *</span>
                </Label>
                <Input
                  id="school"
                  type="text"
                  placeholder="예: 서울고등학교"
                  value={formData.school}
                  onChange={(e) => handleInputChange('school', e.target.value)}
                  className={errors.school ? 'border-red-500' : ''}
                />
                {errors.school && (
                  <p className="text-sm text-red-600">{errors.school}</p>
                )}
              </div>

              {/* 학년 */}
              <div className="space-y-2">
                <Label htmlFor="grade">학년 *</Label>
                <Select 
                  value={formData.grade} 
                  onValueChange={(value) => handleInputChange('grade', value)}
                >
                  <SelectTrigger className={errors.grade ? 'border-red-500' : ''}>
                    <SelectValue placeholder="학년을 선택해주세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1학년">1학년</SelectItem>
                    <SelectItem value="2학년">2학년</SelectItem>
                    <SelectItem value="3학년">3학년</SelectItem>
                    <SelectItem value="4학년">4학년</SelectItem>
                    <SelectItem value="기타">기타</SelectItem>
                  </SelectContent>
                </Select>
                {errors.grade && (
                  <p className="text-sm text-red-600">{errors.grade}</p>
                )}
              </div>

              {/* 주소 */}
              <div className="space-y-2">
                <Label htmlFor="address" className="flex items-center space-x-2">
                  <MapPin className="h-4 w-4 text-gray-500" />
                  <span>주소 *</span>
                </Label>
                <Input
                  id="address"
                  type="text"
                  placeholder="예: 서울시 강남구"
                  value={formData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  className={errors.address ? 'border-red-500' : ''}
                />
                {errors.address && (
                  <p className="text-sm text-red-600">{errors.address}</p>
                )}
              </div>

              {/* 전화번호 */}
              <div className="space-y-2">
                <Label htmlFor="phoneNumber" className="flex items-center space-x-2">
                  <Phone className="h-4 w-4 text-gray-500" />
                  <span>전화번호 *</span>
                </Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="010-1234-5678"
                  value={formData.phoneNumber}
                  onChange={(e) => handlePhoneNumberChange(e.target.value)}
                  className={errors.phoneNumber ? 'border-red-500' : ''}
                  maxLength={13}
                />
                {errors.phoneNumber && (
                  <p className="text-sm text-red-600">{errors.phoneNumber}</p>
                )}
              </div>

              {/* 사용자 유형 */}
              <div className="space-y-2">
                <Label htmlFor="userType">사용자 유형 *</Label>
                <Select 
                  value={formData.userType} 
                  onValueChange={(value) => handleInputChange('userType', value)}
                >
                  <SelectTrigger className={errors.userType ? 'border-red-500' : ''}>
                    <SelectValue placeholder="사용자 유형을 선택해주세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">일반 사용자</SelectItem>
                    <SelectItem value="camp">캠프 참가자</SelectItem>
                  </SelectContent>
                </Select>
                {errors.userType && (
                  <p className="text-sm text-red-600">{errors.userType}</p>
                )}
              </div>

              {/* 완료 버튼 */}
              <Button
                type="submit"
                size="lg"
                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>저장 중...</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5" />
                    <span>회원가입 완료</span>
                  </div>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}