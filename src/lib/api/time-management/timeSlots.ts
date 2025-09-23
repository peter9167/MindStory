import type {
	TimeSlot,
	WeeklyTimeTableBatchOperationResponse
} from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultTimeSlot = (): TimeSlot => ({
	id: `temp-${Date.now()}`,
	weeklyScheduleId: '',
	day: 'MONDAY',
	startTime: '09:00',
	endTime: '10:00',
	activity: '',
	isFixed: false,
	studyHours: null,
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

		// weeklyScheduleId 검증
		if (!item.weeklyScheduleId?.trim()) {
			missingItems.push(`${index + 1}번째 시간슬롯의 주간 스케줄 ID`);
			isValid = false;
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
	async batch(request: { sessionId: string; operations: any }): Promise<WeeklyTimeTableBatchOperationResponse> {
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