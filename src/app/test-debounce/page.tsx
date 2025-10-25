'use client';

import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useState, useCallback, useRef, useEffect } from 'react';

export default function TestDebouncePage() {
	const [localValue, setLocalValue] = useState('');
	const [savedValue, setSavedValue] = useState('');
	const [saveCount, setSaveCount] = useState(0);
	const [saveLog, setSaveLog] = useState<string[]>([]);

	const timerRef = useRef<NodeJS.Timeout | null>(null);

	// Debounced save (1초)
	const handleChange = useCallback((value: string) => {
		// 1. 즉시 로컬 상태 업데이트 (UI 즉시 반영)
		setLocalValue(value);

		// 2. 기존 타이머 취소
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			console.log('⏱️ 타이머 리셋됨');
		}

		// 3. 1초 후 서버 저장 시뮬레이션
		timerRef.current = setTimeout(() => {
			const timestamp = new Date().toLocaleTimeString();
			console.log('💾 저장됨:', value, 'at', timestamp);
			setSavedValue(value);
			setSaveCount(prev => prev + 1);
			setSaveLog(prev => [...prev, `${timestamp}: "${value}"`]);
		}, 1000);
	}, []);

	// 컴포넌트 언마운트 시 타이머 정리
	useEffect(() => {
		return () => {
			if (timerRef.current) {
				clearTimeout(timerRef.current);
			}
		};
	}, []);

	return (
		<div className="container mx-auto p-8 max-w-4xl">
			<h1 className="text-3xl font-bold mb-6">Debounce 테스트 페이지</h1>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{/* 입력 영역 */}
				<Card>
					<CardHeader>
						<CardTitle>입력 테스트</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div>
							<label className="block text-sm font-medium mb-2">
								Debounced Textarea (1초 지연)
							</label>
							<Textarea
								value={localValue}
								onChange={(e) => handleChange(e.target.value)}
								placeholder="타이핑을 시작하세요..."
								className="min-h-[150px]"
							/>
							<p className="text-xs text-gray-500 mt-2">
								💡 타이핑을 멈춘 후 1초 뒤에 저장됩니다. 계속 타이핑하면 타이머가 리셋됩니다.
							</p>
						</div>
					</CardContent>
				</Card>

				{/* 상태 표시 영역 */}
				<Card>
					<CardHeader>
						<CardTitle>상태 모니터링</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div>
							<div className="text-sm font-semibold mb-1">로컬 값 (즉시 반영)</div>
							<div className="p-3 bg-blue-50 rounded border border-blue-200 min-h-[60px] whitespace-pre-wrap">
								{localValue || '(비어있음)'}
							</div>
						</div>

						<div>
							<div className="text-sm font-semibold mb-1">
								저장된 값 (1초 후)
								<span className="ml-2 text-xs text-gray-500">저장 횟수: {saveCount}</span>
							</div>
							<div className="p-3 bg-green-50 rounded border border-green-200 min-h-[60px] whitespace-pre-wrap">
								{savedValue || '(아직 저장 안 됨)'}
							</div>
						</div>

						{/* 저장 로그 */}
						<div>
							<div className="text-sm font-semibold mb-1">저장 로그</div>
							<div className="p-3 bg-gray-50 rounded border border-gray-200 max-h-[200px] overflow-y-auto">
								{saveLog.length === 0 ? (
									<div className="text-xs text-gray-400">저장 기록이 없습니다</div>
								) : (
									<div className="space-y-1">
										{saveLog.map((log, idx) => (
											<div key={idx} className="text-xs text-gray-700">
												{idx + 1}. {log}
											</div>
										))}
									</div>
								)}
							</div>
						</div>
					</CardContent>
				</Card>
			</div>

			{/* 설명 카드 */}
			<Card className="mt-6">
				<CardHeader>
					<CardTitle>테스트 방법</CardTitle>
				</CardHeader>
				<CardContent>
					<ol className="list-decimal list-inside space-y-2 text-sm">
						<li>
							<strong>정상 동작 테스트:</strong> 텍스트를 입력하고 1초간 멈추면 "저장된 값"이 업데이트됩니다.
						</li>
						<li>
							<strong>Debounce 테스트:</strong> 빠르게 계속 타이핑하면 타이머가 계속 리셋되어 저장이 지연됩니다.
						</li>
						<li>
							<strong>성공 조건:</strong> 타이핑을 멈춘 후 정확히 1초 뒤에 한 번만 저장되어야 합니다.
						</li>
						<li>
							<strong>확인:</strong> 브라우저 콘솔(F12)에서 "타이머 리셋됨"과 "저장됨" 메시지를 확인하세요.
						</li>
					</ol>
				</CardContent>
			</Card>
		</div>
	);
}
