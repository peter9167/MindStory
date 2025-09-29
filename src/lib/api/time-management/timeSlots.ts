import type {
	TimeSlot,
	WeeklyTimeTableBatchOperationResponse,
	WeeklyTimeTableBatchOperationRequest
} from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultTimeSlot = (): TimeSlot => ({
	id: `temp-${Date.now()}`,
	fixedScheduleId: '',
	day: 'MONDAY',
	startTime: '09:00',
	endTime: '10:00',
	activity: '',
	isFixed: false,
	studyHours: null,
	netStudyDuration: 0,
	scheduleStartDate: null,
	scheduleEndDate: null,
	createdAt: new Date(),
	updatedAt: new Date()
});

//===========================================
// 검증 함수
//===========================================
export const validateTimeSlots = (items: TimeSlot[]) => {
	const hasData = items.length > 0;

	if (!hasData) {
		return {
			hasData: false,
			isValid: false,
			missingItems: ['주간 시간표가 없습니다']
		};
	}

	const missingItems: string[] = [];
	let isValid = true;

	items.forEach((item, index) => {
		// 시간 검증
		if (!item.startTime?.trim()) {
			missingItems.push(`${index + 1}번째 시간슬롯의 시작 시간`);
			isValid = false;
		}
		if (!item.endTime?.trim()) {
			missingItems.push(`${index + 1}번째 시간슬롯의 종료 시간`);
			isValid = false;
		}

		// 시간 형식 검증 (HH:MM)
		const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
		if (item.startTime && !timePattern.test(item.startTime.trim())) {
			missingItems.push(`${index + 1}번째 시간슬롯의 올바른 시작 시간 형식 (예: 09:00)`);
			isValid = false;
		}
		if (item.endTime && !timePattern.test(item.endTime.trim())) {
			missingItems.push(`${index + 1}번째 시간슬롯의 올바른 종료 시간 형식 (예: 10:00)`);
			isValid = false;
		}

		// 요일 검증
		const validDays = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
		if (!validDays.includes(item.day)) {
			missingItems.push(`${index + 1}번째 시간슬롯의 올바른 요일`);
			isValid = false;
		}

		// fixedScheduleId 검증
		if (!item.fixedScheduleId?.trim()) {
			missingItems.push(`${index + 1}번째 시간슬롯의 고정 스케줄 ID`);
			isValid = false;
		}

		// netStudyDuration 검증
		if (item.netStudyDuration !== null && item.netStudyDuration !== undefined) {
			if (typeof item.netStudyDuration !== 'number' || item.netStudyDuration < 0 || !Number.isInteger(item.netStudyDuration)) {
				missingItems.push(`${index + 1}번째 시간슬롯의 순공시간은 0 이상의 정수여야 합니다`);
				isValid = false;
			}
		}

		// 스케줄 날짜 검증
		if (item.scheduleStartDate !== null && item.scheduleStartDate !== undefined) {
			const startDate = new Date(item.scheduleStartDate);
			if (isNaN(startDate.getTime())) {
				missingItems.push(`${index + 1}번째 시간슬롯의 스케줄 시작 날짜가 유효하지 않습니다`);
				isValid = false;
			}
		}

		if (item.scheduleEndDate !== null && item.scheduleEndDate !== undefined) {
			const endDate = new Date(item.scheduleEndDate);
			if (isNaN(endDate.getTime())) {
				missingItems.push(`${index + 1}번째 시간슬롯의 스케줄 종료 날짜가 유효하지 않습니다`);
				isValid = false;
			}
		}

		// 스케줄 날짜 순서 검증
		if (item.scheduleStartDate && item.scheduleEndDate) {
			const startDate = new Date(item.scheduleStartDate);
			const endDate = new Date(item.scheduleEndDate);
			if (startDate > endDate) {
				missingItems.push(`${index + 1}번째 시간슬롯의 스케줄 종료 날짜는 시작 날짜보다 늦어야 합니다`);
				isValid = false;
			}
		}
	});

	return {
		hasData,
		isValid,
		missingItems
	};
};

const API_BASE = '/api/time-management/time-slots';

export const timeSlotsApi = {
	/**
	 * 시간슬롯 배치 저장
	 */
	async batch(request: { sessionId: string; operations: WeeklyTimeTableBatchOperationRequest['operations'] }): Promise<WeeklyTimeTableBatchOperationResponse> {
		try {
			const response = await fetch(`${API_BASE}/batch`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(request),
			});

			if (!response.ok) {
				throw new Error(`HTTP error! status: ${response.status}`);
			}

			return response.json();
		} catch (error) {
			console.error('Time slots batch error:', error);
			throw error;
		}
	},

	/**
	 * 세션별 시간슬롯 전체 조회
	 */
	async getAll(sessionId: string): Promise<TimeSlot[]> {
		return this.getBySession(sessionId);
	},

	/**
	 * 세션별 시간슬롯 조회
	 */
	async getBySession(sessionId: string): Promise<TimeSlot[]> {
		const response = await fetch(`/api/time-management/time-slots?sessionId=${sessionId}`, {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json',
			},
		});

		if (!response.ok) {
			throw new Error(`HTTP error! status: ${response.status}`);
		}

		const data = await response.json();
		return data.data || [];
	}
};