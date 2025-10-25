'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

// 순수 페이드 애니메이션 정의
const pureFadeStyles = `
  @keyframes pureFadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes pureFadeOut {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  .pure-fade-in {
    animation: pureFadeIn 200ms ease-in-out;
  }

  .pure-fade-out {
    animation: pureFadeOut 200ms ease-in-out;
  }
`;

// 커스텀 Dialog 컴포넌트 (애니메이션 테스트용)
function TestDialog({
  open,
  onOpenChange,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>{children}</DialogPrimitive.Root>;
}

function TestDialogContent({
  className,
  children,
  animationType,
  isPureFade,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  animationType: string;
  isPureFade?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          isPureFade
            ? 'pure-fade-in fixed inset-0 z-50 bg-black/50'
            : 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50'
        )}
      />
      <DialogPrimitive.Content
        className={cn(
          'bg-white fixed z-50 grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-lg border p-6 shadow-lg sm:max-w-lg',
          isPureFade ? 'pure-fade-in' : '',
          animationType,
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
          <XIcon className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export default function TestModalAnimationPage() {
  const [openModal, setOpenModal] = useState<string | null>(null);

  const animations = [
    {
      id: 'current',
      name: '현재 사용 중 (zoom-in-95)',
      description: '95% 크기에서 100%로 확대하면서 페이드인',
      className: 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] duration-200',
      isCurrent: true,
      isPureFade: false,
    },
    {
      id: 'slide-bottom',
      name: '아래에서 위로 슬라이드',
      description: '화면 하단에서 중앙으로 슬라이드',
      className: 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom-1/2 data-[state=open]:slide-in-from-bottom-1/2 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] duration-300',
      isCurrent: false,
      isPureFade: false,
    },
    {
      id: 'slide-right',
      name: '오른쪽에서 왼쪽으로 슬라이드',
      description: '화면 오른쪽에서 중앙으로 슬라이드',
      className: 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-right-1/2 data-[state=open]:slide-in-from-right-1/2 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] duration-300',
      isCurrent: false,
      isPureFade: false,
    },
    {
      id: 'slide-left',
      name: '왼쪽에서 오른쪽으로 슬라이드',
      description: '화면 왼쪽에서 중앙으로 슬라이드',
      className: 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-left-1/2 data-[state=open]:slide-in-from-left-1/2 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] duration-300',
      isCurrent: false,
      isPureFade: false,
    },
    {
      id: 'slide-top',
      name: '위에서 아래로 슬라이드',
      description: '화면 상단에서 중앙으로 슬라이드',
      className: 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-top-1/2 data-[state=open]:slide-in-from-top-1/2 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] duration-300',
      isCurrent: false,
      isPureFade: false,
    },
    {
      id: 'zoom-in-100',
      name: '줌인 (100%)',
      description: '0% 크기에서 100%로 확대',
      className: 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out data-[state=open]:zoom-in top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] duration-200',
      isCurrent: false,
      isPureFade: false,
    },
    {
      id: 'fade-only',
      name: '순수 페이드인만 (커스텀)',
      description: '제자리에서 opacity만 변경 (translate 없음)',
      className: 'top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%]',
      isCurrent: false,
      isPureFade: true,
    },
  ];

  return (
    <>
      {/* 커스텀 페이드 애니메이션 CSS */}
      <style dangerouslySetInnerHTML={{ __html: pureFadeStyles }} />

      <div className="container mx-auto p-4 sm:p-6 max-w-6xl">
        <Card>
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">
            모달 애니메이션 비교 테스트
          </CardTitle>
          <p className="text-sm text-gray-600 mt-2">
            각 버튼을 클릭하여 다양한 모달 애니메이션을 비교하고, 현재 사용 중인 애니메이션을 확인하세요.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {animations.map((animation) => (
              <Card key={animation.id} className="relative">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">
                      {animation.name}
                    </CardTitle>
                    {animation.isCurrent && (
                      <Badge className="bg-primary-600 text-white shrink-0">
                        현재
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    {animation.description}
                  </p>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={() => setOpenModal(animation.id)}
                    className="w-full"
                  >
                    테스트하기
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h3 className="font-semibold text-sm mb-2">💡 확인 포인트</h3>
            <ul className="text-xs text-gray-700 space-y-1">
              <li>• 모달이 어느 방향에서 나타나는지 주의 깊게 관찰하세요</li>
              <li>• 닫힐 때의 애니메이션도 확인하세요</li>
              <li>• 현재 사용 중인 애니메이션(zoom-in-95)이 실제로 어떻게 보이는지 확인하세요</li>
              <li>• 만약 현재 애니메이션이 다르게 보인다면, 다른 설정이 적용되어 있을 수 있습니다</li>
            </ul>
          </div>

          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-sm mb-2">📋 현재 Dialog 설정</h3>
            <div className="text-xs font-mono text-gray-700 bg-white p-3 rounded border">
              <div>위치: top-[50%] left-[50%]</div>
              <div>변환: translate-x-[-50%] translate-y-[-50%]</div>
              <div>애니메이션: zoom-in-95 (95% → 100%)</div>
              <div>지속시간: 200ms</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 각 애니메이션별 모달 */}
      {animations.map((animation) => (
        <TestDialog
          key={animation.id}
          open={openModal === animation.id}
          onOpenChange={(open) => !open && setOpenModal(null)}
        >
          <TestDialogContent animationType={animation.className} isPureFade={animation.isPureFade}>
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">{animation.name}</h2>
                <p className="text-sm text-gray-600 mt-1">{animation.description}</p>
              </div>

              <div className="border-t pt-4">
                <p className="text-xs font-semibold mb-2">적용된 클래스:</p>
                <div className="text-xs font-mono bg-gray-50 p-3 rounded border break-all">
                  {animation.className}
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm text-gray-700">
                  {animation.isCurrent
                    ? '✅ 이것이 현재 일일학습 계획 모달에 사용되는 애니메이션입니다.'
                    : '이 애니메이션으로 변경하려면 dialog.tsx를 수정하면 됩니다.'}
                </p>
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <Button variant="outline" onClick={() => setOpenModal(null)}>
                  닫기
                </Button>
                <Button
                  className="bg-secondary-600 hover:bg-secondary-700"
                  onClick={() => setOpenModal(null)}
                >
                  확인
                </Button>
              </div>
            </div>
          </TestDialogContent>
        </TestDialog>
      ))}
      </div>
    </>
  );
}
