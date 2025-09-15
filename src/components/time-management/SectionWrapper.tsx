'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { SectionStatus } from '@/hooks/useSectionProgress';
import {
	ArrowDown,
	CheckCircle,
	Edit,
	Eye,
	Lightbulb,
	Lock,
	Save
} from 'lucide-react';
import React, { useState, useEffect } from 'react';
import AutoSaveIndicator from './AutoSaveIndicator';

interface SectionWrapperProps {
	id: string;
	title: string;
	description: string;
	children: React.ReactNode;
	section: SectionStatus;
	isEditMode: boolean;
	onToggleEditMode: () => void;
	onComplete: (data?: any) => void;
	onSave?: () => Promise<void>;
	autoSaveStatus?: {
		isSaving: boolean;
		lastSaved: Date | null;
		hasUnsavedChanges: boolean;
	};
	completionTip?: string;
	className?: string;
	hasPendingChanges?: boolean;
	isSaving?: boolean;
}

export default function SectionWrapper({
	id,
	title,
	description,
	children,
	section,
	isEditMode,
	onToggleEditMode,
	onComplete,
	onSave,
	autoSaveStatus,
	completionTip,
	className = "",
	hasPendingChanges = false,
	isSaving = false
}: SectionWrapperProps) {
	// 완료된 섹션은 기본적으로 접혀있고, 활성/미완료 섹션은 펼쳐져 있음
	const [isExpanded, setIsExpanded] = useState(!section.isLocked && !section.isCompleted);

	// 섹션 완료 상태가 변경될 때 자동으로 접힘 처리
	useEffect(() => {
		if (section.isCompleted && isExpanded) {
			// 완료된 섹션은 자동으로 접기
			setIsExpanded(false);
		} else if (!section.isLocked && !section.isCompleted && !isExpanded) {
			// 활성화된 미완료 섹션은 자동으로 펼치기
			setIsExpanded(true);
		}
	}, [section.isCompleted, section.isLocked]);

	const handleToggleExpand = () => {
		if (!section.isLocked) {
			setIsExpanded(!isExpanded);
		}
	};

	return (
		<Card
			id={`section-${id}`}
			className={`
        transition-all duration-300 scroll-mt-32
        ${section.isLocked ? 'opacity-60' : ''}
        ${section.isActive && !section.isCompleted ? 'ring-2 ring-blue-500 shadow-lg' : ''}
        ${section.isCompleted ? 'border-green-500 bg-green-50/30' : ''}
        ${className}
      `}
		>
			<CardHeader className="cursor-pointer" onClick={handleToggleExpand}>
				<div className="flex items-center justify-between">
					<div className="flex items-center space-x-3">
						<div className="flex items-center space-x-2">
							<h2 className="text-2xl font-bold text-gray-900">{title}</h2>
							<ArrowDown className={`
                h-5 w-5 text-gray-400 transition-transform duration-200
                ${isExpanded ? 'rotate-180' : ''}
              `} />
						</div>

						{/* 상태 배지들 */}
						<div className="flex items-center space-x-2">
							{section.isCompleted && (
								<Badge className="bg-green-600 hover:bg-green-700">
									<CheckCircle className="h-3 w-3 mr-1" />
									완료됨
								</Badge>
							)}

							{section.isLocked && (
								<Badge variant="outline" className="border-gray-400 text-gray-600">
									<Lock className="h-3 w-3 mr-1" />
									잠김
								</Badge>
							)}

							{section.isActive && !section.isCompleted && (
								<Badge variant="outline" className="border-blue-500 text-blue-700">
									진행 중
								</Badge>
							)}
						</div>
					</div>

					{/* 오른쪽 컨트롤들 */}
					{!section.isLocked && isExpanded && (
						<div className="flex items-center space-x-3">
							{/* 자동 저장 상태 */}
							{autoSaveStatus && (
								<AutoSaveIndicator
									isSaving={autoSaveStatus.isSaving}
									lastSaved={autoSaveStatus.lastSaved}
									hasUnsavedChanges={autoSaveStatus.hasUnsavedChanges}
								/>
							)}

							{/* Edit/View 토글 버튼 */}
							<Button
								onClick={(e) => {
									e.stopPropagation();
									onToggleEditMode();
								}}
								variant="outline"
								size="sm"
								className="flex items-center space-x-2"
							>
								{isEditMode ? (
									<>
										<Eye className="h-4 w-4" />
										<span>보기</span>
									</>
								) : (
									<>
										<Edit className="h-4 w-4" />
										<span>편집</span>
									</>
								)}
							</Button>
						</div>
					)}
				</div>

				{/* 설명 */}
				<p className="text-gray-600 mt-2">{description}</p>
			</CardHeader>

			{isExpanded && (
				<CardContent>
					{section.isLocked ? (
						<div className="text-center py-16 text-gray-500">
							<Lock className="h-16 w-16 mx-auto mb-4 opacity-30" />
							<h3 className="text-lg font-medium mb-2">이 섹션은 잠겨있습니다</h3>
							<p className="text-sm">이전 섹션을 완료하면 잠금이 해제됩니다.</p>
						</div>
					) : (
						<>
							{children}

							{/* 완료 팁 */}
							{!section.isCompleted && completionTip && (
								<div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
									<div className="flex items-start space-x-3">
										<Lightbulb className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
										<div>
											<h4 className="text-sm font-medium text-blue-900 mb-1">완료 가이드</h4>
											<p className="text-sm text-blue-800">{completionTip}</p>
										</div>
									</div>
								</div>
							)}

							{/* 완료/저장 버튼 영역 */}
							{(section.isActive || section.isCompleted) && isEditMode && (
								<div className="mt-6 flex justify-center gap-4">
									{/* 완료하기 버튼 (섹션이 아직 완료되지 않은 경우만) */}
									{!section.isCompleted && (
										<Button
											onClick={async () => {
												// 저장 후 완료 처리
												if (onSave) {
													await onSave();
												}
												onComplete(section.data);
											}}
											disabled={isSaving}
											className="bg-green-600 hover:bg-green-700 text-white px-8 py-2 disabled:opacity-50"
										>
											{isSaving ? (
												<>
													<div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
													저장 및 완료 중...
												</>
											) : (
												<>
													<Save className="h-4 w-4 mr-2" />
													저장 및 완료하기
												</>
											)}
										</Button>
									)}

									{/* 저장하기 버튼 (섹션 완료 후에만 활성화) */}
									{section.isCompleted && onSave && (
										<Button
											onClick={onSave}
											disabled={isSaving || !hasPendingChanges}
											className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2 disabled:opacity-50"
										>
											{isSaving ? (
												<>
													<div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
													저장 중...
												</>
											) : (
												<>
													<Save className="h-4 w-4 mr-2" />
													저장하기
												</>
											)}
										</Button>
									)}
								</div>
							)}
						</>
					)}
				</CardContent>
			)}
		</Card>
	);
}