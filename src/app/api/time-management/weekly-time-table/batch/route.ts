import { verifyTokenFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import type {
	BatchOperationError,
	WeeklyTimeTableBatchOperationRequest,
	WeeklyTimeTableBatchOperationResponse
} from '@/types/time-management';
import { DayOfWeek } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

// 시간 계산 함수
function calculateTimeSlotDuration(startTime: string, endTime: string): number {
	const [startHour, startMin] = startTime.split(':').map(Number);
	const [endHour, endMin] = endTime.split(':').map(Number);

	const startMinutes = startHour * 60 + startMin;
	const endMinutes = endHour * 60 + endMin;

	return endMinutes - startMinutes;
}

// 검증 함수들
function validateTimeSlot(startTime: unknown, endTime: unknown): { isValid: boolean; error?: string } {
	if (!startTime || typeof startTime !== 'string' || startTime.trim() === '') {
		return { isValid: false, error: '시작 시간은 필수입니다.' };
	}
	if (!endTime || typeof endTime !== 'string' || endTime.trim() === '') {
		return { isValid: false, error: '종료 시간은 필수입니다.' };
	}

	// 시간 형식 검증 (HH:MM)
	const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
	if (!timePattern.test(startTime.trim())) {
		return { isValid: false, error: '올바른 시작 시간 형식이 아닙니다. (예: 09:00)' };
	}
	if (!timePattern.test(endTime.trim())) {
		return { isValid: false, error: '올바른 종료 시간 형식이 아닙니다. (예: 10:00)' };
	}

	return { isValid: true };
}

function validateDay(day: unknown): { isValid: boolean; error?: string } {
	if (!day || typeof day !== 'string') {
		return { isValid: false, error: '요일은 필수입니다.' };
	}

	const validDays = Object.values(DayOfWeek);
	if (!validDays.includes(day as DayOfWeek)) {
		return { isValid: false, error: '올바른 요일이 아닙니다.' };
	}

	return { isValid: true };
}

/**
 * POST /api/time-management/weekly-time-table/batch
 * 주간 시간표 배치 처리 - TimeSlot 모델 사용
 * 단순화된 TimeSlot 구조로 isFixed(Boolean) + studyHours 직접 관리
 */
export async function POST(
	request: NextRequest
): Promise<NextResponse<WeeklyTimeTableBatchOperationResponse>> {
	try {
		// 1. 인증 확인
		const authResult = await verifyTokenFromRequest(request);
		if (!authResult.success || !authResult.user) {
			return NextResponse.json(
				{
					success: false,
					results: { created: [], updated: [], deleted: [], errors: [] }
				},
				{ status: 401 }
			);
		}

		// 2. 요청 데이터 파싱
		const body: WeeklyTimeTableBatchOperationRequest = await request.json();
		const { sessionId, operations } = body;

		// 3. Prisma 트랜잭션으로 배치 처리
		const results = await prisma.$transaction(async (tx: any) => {
			const stats = {
				createdCount: 0,
				updatedCount: 0,
				deletedCount: 0,
				errors: [] as BatchOperationError[]
			};

			const userId = authResult.user!.id;

			// DELETE 작업 먼저 처리 - TimeSlot 모델 사용
			if (operations.delete && operations.delete.length > 0) {
				try {
					const deleteResult = await (tx as any).timeSlot.deleteMany({
						where: {
							id: { in: operations.delete },
							weeklySchedule: { userId } // 보안: 자신의 데이터만 삭제 가능
						}
					});

					// 성공적으로 삭제된 개수 기록
					stats.deletedCount = deleteResult.count;

					// 삭제된 개수가 요청된 개수와 다르면 일부 실패한 것으로 처리
					if (deleteResult.count !== operations.delete.length) {
						console.warn(`삭제 요청: ${operations.delete.length}개, 실제 삭제: ${deleteResult.count}개`);
					}
				} catch (error) {
					console.error('벌크 삭제 실패:', error);
				}
			}

			// CREATE 작업 처리 - TimeSlot 모델 사용
			if (operations.create && operations.create.length > 0) {
				for (const [index, createData] of operations.create.entries()) {
					try {
						// 시간 검증
						const timeSlotValidation = validateTimeSlot(createData.startTime, createData.endTime);
						if (!timeSlotValidation.isValid) {
							stats.errors.push({
								operation: 'create',
								index,
								error: timeSlotValidation.error!
							});
							continue;
						}

						// 요일 검증
						const dayValidation = validateDay(createData.day);
						if (!dayValidation.isValid) {
							stats.errors.push({
								operation: 'create',
								index,
								error: dayValidation.error!
							});
							continue;
						}

						// TimeSlot 테이블에 생성
						await (tx as any).timeSlot.create({
							data: {
								weeklyScheduleId: createData.weeklyScheduleId,
								day: createData.day as DayOfWeek,
								startTime: createData.startTime?.toString()?.trim() || '',
								endTime: createData.endTime?.toString()?.trim() || '',
								activity: createData.activity || '',
								isFixed: createData.isFixed || false,
								studyHours: createData.studyHours || null
							},
						});

						stats.createdCount++;
					} catch (error) {
						console.error(`생성 실패 (Index: ${index}):`, error);
						stats.errors.push({
							operation: 'create',
							index,
							error: error instanceof Error ? error.message : '생성에 실패했습니다.'
						});
					}
				}
			}

			// UPDATE 작업 처리 - TimeSlot 모델 사용
			if (operations.update && operations.update.length > 0) {
				for (const { id, data: updateData } of operations.update) {
					try {
						// 시간 검증 (필드가 정의된 경우만)
						if ((updateData.startTime !== undefined || updateData.endTime !== undefined)) {
							const timeSlotValidation = validateTimeSlot(
								updateData.startTime,
								updateData.endTime
							);
							if (!timeSlotValidation.isValid) {
								stats.errors.push({
									operation: 'update',
									id,
									error: timeSlotValidation.error!
								});
								continue;
							}
						}

						// 요일 검증 (필드가 정의된 경우만)
						if (updateData.day !== undefined) {
							const dayValidation = validateDay(updateData.day);
							if (!dayValidation.isValid) {
								stats.errors.push({
									operation: 'update',
									id,
									error: dayValidation.error!
								});
								continue;
							}
						}

						// 업데이트할 데이터 준비 (undefined 필드는 제외)
						const updateFields: Record<string, unknown> = {};

						// 기본 필드들
						if (updateData.startTime !== undefined) {
							updateFields.startTime = typeof updateData.startTime === 'string' ? updateData.startTime.trim() : updateData.startTime;
						}
						if (updateData.endTime !== undefined) {
							updateFields.endTime = typeof updateData.endTime === 'string' ? updateData.endTime.trim() : updateData.endTime;
						}
						if (updateData.day !== undefined) updateFields.day = updateData.day;
						if (updateData.activity !== undefined) updateFields.activity = updateData.activity;
						if (updateData.isFixed !== undefined) updateFields.isFixed = updateData.isFixed;
						if (updateData.studyHours !== undefined) updateFields.studyHours = updateData.studyHours;

						await (tx as any).timeSlot.update({
							where: {
								id,
								weeklySchedule: { userId } // 보안: 자신의 데이터만 수정 가능
							},
							data: updateFields,
						});

						stats.updatedCount++;
					} catch (error) {
						console.error(`수정 실패 (ID: ${id}):`, error);
						stats.errors.push({
							operation: 'update',
							id,
							error: error instanceof Error ? error.message : '수정에 실패했습니다.'
						});
					}
				}
			}

			// DailyTimeSummary 자동 계산 및 업데이트
			if (sessionId) {
				const weeklyScheduleIds = Array.from(new Set([
					...(operations.create?.map(item => item.weeklyScheduleId) || []),
					// update의 경우 요청에서 weeklyScheduleId를 직접 사용
					...(operations.update?.length ? [body.weeklyScheduleId] : [])
				])).filter(Boolean);

				// 각 weeklySchedule에 대해 DailyTimeSummary 재계산
				for (const weeklyScheduleId of weeklyScheduleIds) {
					try {
						// 해당 WeeklySchedule의 모든 TimeSlot 조회
						const timeSlots = await tx.timeSlot.findMany({
							where: { weeklyScheduleId }
						});

						// 기존 DailyTimeSummary 데이터 조회 (순공시간 보존용)
						const existingDailySummaries = await tx.dailyTimeSummary.findMany({
							where: { weeklyScheduleId }
						});

						// 기존 순공시간 데이터를 맵으로 변환
						const existingNetTimeMap = new Map();
						existingDailySummaries.forEach(summary => {
							existingNetTimeMap.set(summary.day, summary.netStudyTimeMinutes);
						});

						// 요일별로 집계
						const dailySummaries = new Map();

						// 각 요일의 순공시간 정보를 별도로 추적 (중복 방지)
						const dailyStudyHours = new Map();

						for (const slot of timeSlots) {
							const day = slot.day;
							if (!dailySummaries.has(day)) {
								// 기존 순공시간 데이터 보존
								const existingNetTime = existingNetTimeMap.get(day) || 0;
								dailySummaries.set(day, {
									fixedTimeMinutes: 0,
									availableTimeMinutes: 0,
									netStudyTimeMinutes: existingNetTime
								});
								dailyStudyHours.set(day, { hasNewStudyHours: false, totalStudyMinutes: 0 });
							}

							const summary = dailySummaries.get(day);
							const studyInfo = dailyStudyHours.get(day);
							const duration = calculateTimeSlotDuration(slot.startTime, slot.endTime);

							if (slot.isFixed) {
								summary.fixedTimeMinutes += duration;
							} else {
								summary.availableTimeMinutes += duration;
								// studyHours가 있는 경우 누적 (같은 요일 내 여러 슬롯의 순공시간 합계)
								if (slot.studyHours !== null && slot.studyHours !== undefined) {
									studyInfo.hasNewStudyHours = true;
									studyInfo.totalStudyMinutes += slot.studyHours * 60; // 시간을 분으로 변환
								}
							}
						}

						// 각 요일의 순공시간 최종 결정
						for (const [day, studyInfo] of dailyStudyHours) {
							const summary = dailySummaries.get(day);
							if (studyInfo.hasNewStudyHours) {
								// 새로운 studyHours 데이터가 있으면 해당 값 사용
								summary.netStudyTimeMinutes = studyInfo.totalStudyMinutes;
							}
							// hasNewStudyHours가 false인 경우 기존 값 유지 (이미 설정됨)
						}

						// 요일별 DailyTimeSummary가 없는 경우를 위한 처리
						const allDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
						for (const day of allDays) {
							if (!dailySummaries.has(day)) {
								// TimeSlot이 없는 요일도 기존 순공시간 데이터는 보존
								const existingNetTime = existingNetTimeMap.get(day) || 0;
								dailySummaries.set(day, {
									fixedTimeMinutes: 0,
									availableTimeMinutes: 0,
									netStudyTimeMinutes: existingNetTime
								});
							}
						}

						// DailyTimeSummary 업데이트
						for (const [day, summary] of dailySummaries) {
							await tx.dailyTimeSummary.upsert({
								where: {
									weeklyScheduleId_day: {
										weeklyScheduleId,
										day
									}
								},
								update: summary,
								create: {
									weeklyScheduleId,
									day,
									...summary
								}
							});
						}
					} catch (error) {
						console.error(`DailyTimeSummary 계산 실패 for ${weeklyScheduleId}:`, error);
					}
				}
			}

			return stats;
		});

		// 4. 응답 반환
		return NextResponse.json({
			success: true,
			message: `${results.createdCount}개 생성, ${results.updatedCount}개 수정, ${results.deletedCount}개 삭제 완료. DailyTimeSummary 자동 업데이트됨.`,
			stats: {
				created: results.createdCount,
				updated: results.updatedCount,
				deleted: results.deletedCount,
				errors: results.errors.length
			},
			errors: results.errors
		});

	} catch (error) {
		console.error('TimeSlot 배치 처리 중 오류:', error);
		return NextResponse.json(
			{
				success: false,
				message: '배치 처리 중 오류가 발생했습니다.',
				stats: { created: 0, updated: 0, deleted: 0, errors: 0 },
				errors: []
			},
			{ status: 500 }
		);
	}
}