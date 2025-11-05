'use client';

import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

interface AITutorGuideProps {
	title?: string;
	objectives: string[];
	method: string;
	requiredFields: string[];
}

export function AITutorGuide({
	title = "AI 학습 가이드",
	objectives,
	method,
	requiredFields
}: AITutorGuideProps) {
	const [isExpanded, setIsExpanded] = useState(true);

	return (
		<div className="mb-6">
			{/* 토글 버튼 */}
			<div className="flex items-center justify-between mb-4 bg-primary-50 p-3 rounded-lg border border-primary-200">
				<div className="flex items-center gap-2">
					<span className="text-base font-bold text-primary-700">{title}</span>
				</div>
				<Button
					variant="outline"
					size="sm"
					onClick={() => setIsExpanded(!isExpanded)}
					className="h-9 px-3 border-primary-600 text-primary-700 hover:bg-primary-100"
				>
					{isExpanded ? (
						<>
							<ChevronUp className="h-4 w-4 mr-1" />
							<span className="text-sm font-medium">숨기기</span>
						</>
					) : (
						<>
							<ChevronDown className="h-4 w-4 mr-1" />
							<span className="text-sm font-medium">보기</span>
						</>
					)}
				</Button>
			</div>

			{/* AI 튜터 말풍선 */}
			{isExpanded && (
				<div className="ai-tutor-container">
					<div className="flex gap-6 items-start">
						{/* Teacher 이미지 */}
						<div className="ai-tutor-avatar">
							<Image
								src="/teacher.png"
								alt="AI 학습 가이드"
								width={96}
								height={96}
								className="rounded-full border-4 border-primary-600 shadow-lg"
								priority
							/>
						</div>

						{/* 말풍선 */}
						<div className="ai-tutor-bubble">
							{/* 말풍선 꼬리 */}
							<div className="ai-tutor-tail" />

							{/* 활동목표 */}
							<div className="mb-5">
								<h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-lg">
									<span className="text-2xl">📋</span>
									활동목표
								</h4>
								<div className="space-y-3">
									{objectives.map((objective, index) => (
										<p key={index} className="text-base text-gray-800 leading-relaxed font-medium">
											{objective}
										</p>
									))}
								</div>
							</div>

							{/* 활동방법 */}
							<div className="mb-5">
								<h4 className="font-bold text-gray-900 mb-3 flex items-center gap-2 text-lg">
									<span className="text-2xl">✏️</span>
									활동방법
								</h4>
								<p className="text-base text-gray-800 leading-relaxed font-medium">{method}</p>
							</div>

							{/* 필수 입력 항목 */}
							{requiredFields.length > 0 && (
								<div className="pt-4 border-t-2 border-primary-200">
									<p className="text-sm text-gray-700 font-bold mb-2">※ 필수 입력 항목</p>
									<ul className="text-sm text-gray-700 space-y-1.5 font-medium">
										{requiredFields.map((field, index) => (
											<li key={index}>• {field}</li>
										))}
									</ul>
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			<style jsx>{`
				.ai-tutor-container {
					animation: slideDown 0.5s ease-out;
				}

				.ai-tutor-avatar {
					flex-shrink: 0;
					animation: bounce 0.6s ease-out;
				}

				.ai-tutor-bubble {
					position: relative;
					background: linear-gradient(135deg, #ffffff 0%, #f0fdf7 100%);
					border: 3px solid #16a34a;
					border-radius: 16px;
					padding: 28px;
					flex: 1;
					box-shadow: 0 4px 20px rgba(22, 163, 74, 0.15), 0 2px 8px rgba(0, 0, 0, 0.08);
					animation: fadeInSlide 0.5s ease-out 0.1s backwards;
				}

				.ai-tutor-tail {
					position: absolute;
					left: -12px;
					top: 30px;
					width: 0;
					height: 0;
					border-style: solid;
					border-width: 12px 12px 12px 0;
					border-color: transparent white transparent transparent;
				}

				.ai-tutor-tail::before {
					content: '';
					position: absolute;
					left: 3px;
					top: -13px;
					width: 0;
					height: 0;
					border-style: solid;
					border-width: 13px 13px 13px 0;
					border-color: transparent #16a34a transparent transparent;
				}

				@keyframes slideDown {
					from {
						opacity: 0;
						transform: translateY(-10px);
					}
					to {
						opacity: 1;
						transform: translateY(0);
					}
				}

				@keyframes bounce {
					0% {
						opacity: 0;
						transform: scale(0.8) translateY(-10px);
					}
					50% {
						transform: scale(1.05);
					}
					100% {
						opacity: 1;
						transform: scale(1) translateY(0);
					}
				}

				@keyframes fadeInSlide {
					from {
						opacity: 0;
						transform: translateX(-10px);
					}
					to {
						opacity: 1;
						transform: translateX(0);
					}
				}
			`}</style>
		</div>
	);
}
