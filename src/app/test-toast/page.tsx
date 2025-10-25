'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function TestToastPage() {
	return (
		<div className="container mx-auto p-8">
			<h1 className="text-3xl font-bold mb-8">Toast 테스트 페이지</h1>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{/* 기본 타입들 */}
				<Card>
					<CardHeader>
						<CardTitle>기본 타입</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() => toast('기본 메시지입니다')}
							variant="outline"
							className="w-full"
						>
							기본 Toast
						</Button>

						<Button
							onClick={() => toast.success('성공했습니다!')}
							className="w-full bg-green-600 hover:bg-green-700"
						>
							Success Toast
						</Button>

						<Button
							onClick={() => toast.error('오류가 발생했습니다')}
							className="w-full bg-red-600 hover:bg-red-700"
						>
							Error Toast
						</Button>

						<Button
							onClick={() => toast.info('정보 메시지입니다')}
							className="w-full bg-blue-600 hover:bg-blue-700"
						>
							Info Toast
						</Button>

						<Button
							onClick={() => toast.warning('경고 메시지입니다')}
							className="w-full bg-yellow-600 hover:bg-yellow-700"
						>
							Warning Toast
						</Button>

						<Button
							onClick={() => toast.loading('로딩 중...')}
							className="w-full bg-gray-600 hover:bg-gray-700"
						>
							Loading Toast
						</Button>
					</CardContent>
				</Card>

				{/* Duration 옵션 */}
				<Card>
					<CardHeader>
						<CardTitle>Duration (지속 시간)</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() => toast.info('1초 후 사라집니다', { duration: 1000 })}
							variant="outline"
							className="w-full"
						>
							1초 (짧음)
						</Button>

						<Button
							onClick={() => toast.info('3초 후 사라집니다', { duration: 3000 })}
							variant="outline"
							className="w-full"
						>
							3초 (기본)
						</Button>

						<Button
							onClick={() => toast.info('5초 후 사라집니다', { duration: 5000 })}
							variant="outline"
							className="w-full"
						>
							5초 (길게)
						</Button>

						<Button
							onClick={() => toast.info('10초 후 사라집니다', { duration: 10000 })}
							variant="outline"
							className="w-full"
						>
							10초 (아주 길게)
						</Button>

						<Button
							onClick={() => toast.info('수동으로 닫을 때까지 유지됩니다', { duration: Infinity })}
							variant="outline"
							className="w-full"
						>
							무한 (Infinity)
						</Button>
					</CardContent>
				</Card>

				{/* Description 옵션 */}
				<Card>
					<CardHeader>
						<CardTitle>Description (설명 추가)</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() =>
								toast.success('성공!', {
									description: '모든 데이터가 저장되었습니다.',
								})
							}
							className="w-full bg-green-600 hover:bg-green-700"
						>
							설명 포함 Success
						</Button>

						<Button
							onClick={() =>
								toast.info('💡 팁', {
									description: '학습 로드맵에서 날짜를 선택하면 월간 계획에 자동으로 추가됩니다',
									duration: 5000,
								})
							}
							className="w-full bg-blue-600 hover:bg-blue-700"
						>
							팁 메시지 (긴 설명)
						</Button>

						<Button
							onClick={() =>
								toast.error('저장 실패', {
									description: '네트워크 연결을 확인하고 다시 시도해주세요.',
								})
							}
							className="w-full bg-red-600 hover:bg-red-700"
						>
							설명 포함 Error
						</Button>
					</CardContent>
				</Card>

				{/* Action 버튼 */}
				<Card>
					<CardHeader>
						<CardTitle>Action (액션 버튼)</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() =>
								toast.success('파일이 삭제되었습니다', {
									action: {
										label: '실행 취소',
										onClick: () => toast.info('실행 취소됨'),
									},
									duration: 5000,
								})
							}
							className="w-full bg-green-600 hover:bg-green-700"
						>
							실행 취소 버튼
						</Button>

						<Button
							onClick={() =>
								toast.info('새 메시지가 있습니다', {
									action: {
										label: '보기',
										onClick: () => toast.success('메시지 확인!'),
									},
								})
							}
							className="w-full bg-blue-600 hover:bg-blue-700"
						>
							보기 버튼
						</Button>

						<Button
							onClick={() =>
								toast.error('오류 발생', {
									description: '서버 연결에 실패했습니다',
									action: {
										label: '재시도',
										onClick: () => toast.loading('재시도 중...'),
									},
									duration: Infinity,
								})
							}
							className="w-full bg-red-600 hover:bg-red-700"
						>
							재시도 버튼 (무한)
						</Button>
					</CardContent>
				</Card>

				{/* Position 옵션 */}
				<Card>
					<CardHeader>
						<CardTitle>Position (위치)</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() => toast('상단 왼쪽', { position: 'top-left' })}
							variant="outline"
							className="w-full"
						>
							Top Left
						</Button>

						<Button
							onClick={() => toast('상단 중앙', { position: 'top-center' })}
							variant="outline"
							className="w-full"
						>
							Top Center
						</Button>

						<Button
							onClick={() => toast('상단 오른쪽', { position: 'top-right' })}
							variant="outline"
							className="w-full"
						>
							Top Right
						</Button>

						<Button
							onClick={() => toast('하단 왼쪽', { position: 'bottom-left' })}
							variant="outline"
							className="w-full"
						>
							Bottom Left
						</Button>

						<Button
							onClick={() => toast('하단 중앙', { position: 'bottom-center' })}
							variant="outline"
							className="w-full"
						>
							Bottom Center
						</Button>

						<Button
							onClick={() => toast('하단 오른쪽 (기본)', { position: 'bottom-right' })}
							variant="outline"
							className="w-full"
						>
							Bottom Right (기본)
						</Button>
					</CardContent>
				</Card>

				{/* 복합 예제 */}
				<Card>
					<CardHeader>
						<CardTitle>실전 예제</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() =>
								toast.success('월간 계획이 생성되었습니다', {
									description: '2025년 10월 23일',
									duration: 3000,
								})
							}
							className="w-full bg-green-600 hover:bg-green-700"
						>
							월간 계획 생성
						</Button>

						<Button
							onClick={() =>
								toast.info('💡 첫 사용 팁', {
									description: '날짜를 선택하면 월간 계획에 자동으로 추가됩니다',
									duration: 5000,
								})
							}
							className="w-full bg-blue-600 hover:bg-blue-700"
						>
							첫 사용 가이드
						</Button>

						<Button
							onClick={() =>
								toast('⏰ 자동 저장됨', {
									description: '모든 변경사항이 저장되었습니다',
									duration: 2000,
								})
							}
							variant="outline"
							className="w-full"
						>
							Auto-save 알림
						</Button>

						<Button
							onClick={() => {
								const toastId = toast.loading('데이터 저장 중...');
								setTimeout(() => {
									toast.success('저장 완료!', { id: toastId });
								}, 2000);
							}}
							className="w-full bg-primary-600 hover:bg-primary-700"
						>
							Loading → Success 전환
						</Button>

						<Button
							onClick={() =>
								toast.warning('검증 오류', {
									description: '필수 항목을 입력해주세요:\n• 과목명\n• 교재명(출판사)\n• 시작일',
									duration: 5000,
									action: {
										label: '확인',
										onClick: () => { },
									},
								})
							}
							className="w-full bg-yellow-600 hover:bg-yellow-700"
						>
							검증 오류 (여러 항목)
						</Button>
					</CardContent>
				</Card>

				{/* 커스텀 아이콘 */}
				<Card>
					<CardHeader>
						<CardTitle>Custom Icon (커스텀 아이콘)</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<Button
							onClick={() =>
								toast('새 메시지', {
									icon: '📧',
								})
							}
							variant="outline"
							className="w-full"
						>
							📧 메일 아이콘
						</Button>

						<Button
							onClick={() =>
								toast.success('축하합니다!', {
									icon: '🎉',
								})
							}
							className="w-full bg-green-600 hover:bg-green-700"
						>
							🎉 축하 아이콘
						</Button>

						<Button
							onClick={() =>
								toast.info('새 기능', {
									icon: '✨',
									description: '월간 계획 탭이 추가되었습니다',
								})
							}
							className="w-full bg-blue-600 hover:bg-blue-700"
						>
							✨ 반짝임 아이콘
						</Button>

						<Button
							onClick={() =>
								toast('안내', {
									icon: '💡',
									description: '학습 로드맵에서 날짜 선택 시 자동 추가',
									duration: 5000,
								})
							}
							variant="outline"
							className="w-full"
						>
							💡 전구 아이콘
						</Button>
					</CardContent>
				</Card>

				{/* Promise 처리 */}
				<Card className="md:col-span-2">
					<CardHeader>
						<CardTitle>Promise (비동기 처리)</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-3">
							<Button
								onClick={() => {
									const promise = new Promise((resolve) =>
										setTimeout(() => resolve({ name: '국어' }), 2000)
									);

									toast.promise(promise, {
										loading: '과목 추가 중...',
										success: (data: any) => `${data.name} 과목이 추가되었습니다`,
										error: '과목 추가에 실패했습니다',
									});
								}}
								className="w-full bg-primary-600 hover:bg-primary-700"
							>
								Promise Success (2초)
							</Button>

							<Button
								onClick={() => {
									const promise = new Promise((_, reject) =>
										setTimeout(() => reject(new Error('Network error')), 2000)
									);

									toast.promise(promise, {
										loading: '데이터 저장 중...',
										success: '저장 완료!',
										error: '저장 실패',
									});
								}}
								className="w-full bg-red-600 hover:bg-red-700"
							>
								Promise Error (2초)
							</Button>

							<Button
								onClick={() => {
									toast.dismiss();
								}}
								variant="outline"
								className="w-full"
							>
								모든 Toast 닫기
							</Button>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
