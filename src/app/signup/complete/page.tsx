'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle, School, MapPin, Phone } from 'lucide-react';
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

const GRADE_OPTIONS = [
  '초등학교 1학년',
  '초등학교 2학년',
  '초등학교 3학년',
  '초등학교 4학년',
  '초등학교 5학년',
  '초등학교 6학년',
  '중학교 1학년',
  '중학교 2학년',
  '중학교 3학년',
  '고등학교 1학년',
  '고등학교 2학년',
  '고등학교 3학년'
];

export default function SignupCompletePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isDirectInput, setIsDirectInput] = useState(false);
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
        alert('프로필 업데이트에 실패했습니다. 다시 시도해주세요.');
      }
    } catch (error) {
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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin mx-auto mb-4" style={{ borderColor: '#16a34a transparent transparent transparent' }} />
          <p className="text-gray-600">사용자 정보를 확인하고 있습니다...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 py-16">
      <div className="w-full max-w-md">
        {/* 로그인 카드 */}
        <Card className="shadow-md">
          <CardHeader className="space-y-2 pb-6">
            <div className="flex items-center justify-center space-x-3 mb-2">
              <Image
                src={user.profileImgUrl || '/default-avatar.svg'}
                alt="프로필"
                width={40}
                height={40}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div className="text-center">
                <CardTitle className="text-xl font-semibold">{user.name}님, 환영합니다!</CardTitle>
              </div>
            </div>
            <CardDescription className="text-center text-gray-600">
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
                  placeholder="예: 서울중학교"
                  value={formData.school}
                  onChange={(e) => handleInputChange('school', e.target.value)}
                  className={`text-sm text-left placeholder:text-gray-500 focus-visible:ring-0 ${errors.school ? 'border-red-500' : ''}`}
                />
                {errors.school && (
                  <p className="text-sm text-red-600">{errors.school}</p>
                )}
              </div>

              {/* 학년 */}
              <div className="space-y-2">
                <Label htmlFor="grade">학년 *</Label>
                {isDirectInput ? (
                  <Input
                    id="grade"
                    type="text"
                    value={formData.grade}
                    onChange={(e) => handleInputChange('grade', e.target.value)}
                    placeholder="학년을 입력하세요"
                    className={`text-sm text-left placeholder:text-gray-500 focus-visible:ring-0 ${errors.grade ? 'border-red-500' : ''}`}
                  />
                ) : (
                  <Select
                    key={formData.grade || 'empty'}
                    value={formData.grade || ''}
                    onValueChange={(value) => {
                      if (value === '직접입력') {
                        setIsDirectInput(true);
                        handleInputChange('grade', '');
                      } else {
                        handleInputChange('grade', value);
                      }
                    }}
                  >
                    <SelectTrigger className={`!w-full text-sm border-gray-700 !justify-start !text-left data-[placeholder]:text-gray-500 focus-visible:ring-0 ${errors.grade ? 'border-red-500' : ''}`}>
                      <SelectValue placeholder="학년을 선택해주세요" className="text-sm text-left" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[200px] overflow-y-auto">
                      {GRADE_OPTIONS.map((grade) => (
                        <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                      ))}
                      <SelectItem value="직접입력">직접입력</SelectItem>
                    </SelectContent>
                  </Select>
                )}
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
                  className={`text-sm text-left placeholder:text-gray-500 focus-visible:ring-0 ${errors.address ? 'border-red-500' : ''}`}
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
                  className={`text-sm text-left placeholder:text-gray-500 focus-visible:ring-0 ${errors.phoneNumber ? 'border-red-500' : ''}`}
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
                  <SelectTrigger className={`!w-full text-sm border-gray-700 !justify-start !text-left data-[placeholder]:text-gray-500 focus-visible:ring-0 ${errors.userType ? 'border-red-500' : ''}`}>
                    <SelectValue placeholder="사용자 유형을 선택해주세요" className="text-sm text-left" />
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
                className="w-full h-12 primary-700 hover:primary-600 text-white font-medium"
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