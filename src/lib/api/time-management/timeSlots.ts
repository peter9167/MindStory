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
	startDateTime: new Date(),
	endDateTime: new Date(),
	activity: '',
	isFixed: false,
	studyHours: null,
	netStudyTimeId: null,
	netStudyTime: null,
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
		// DateTime 검증
		if (!item.startDateTime) {
			missingItems.push(`${index + 1}번째 시간슬롯의 시작 시간`);
			isValid = false;
		} else {
			const startDate = new Date(item.startDateTime);
			if (isNaN(startDate.getTime())) {
				missingItems.push(`${index + 1}번째 시간슬롯의 유효한 시작 시간`);
				isValid = false;
			}
		}

		if (!item.endDateTime) {
			missingItems.push(`${index + 1}번째 시간슬롯의 종료 시간`);
			isValid = false;
		} else {
			const endDate = new Date(item.endDateTime);
			if (isNaN(endDate.getTime())) {
				missingItems.push(`${index + 1}번째 시간슬롯의 유효한 종료 시간`);
				isValid = false;
			}
		}

		// 시간 순서 검증
		if (item.startDateTime && item.endDateTime) {
			const startDate = new Date(item.startDateTime);
			const endDate = new Date(item.endDateTime);
			if (startDate >= endDate) {
				missingItems.push(`${index + 1}번째 시간슬롯의 종료 시간은 시작 시간보다 늦어야 합니다`);
				isValid = false;
			}
		}

		// fixedScheduleId 검증
		if (!item.fixedScheduleId?.trim()) {
			missingItems.push(`${index + 1}번째 시간슬롯의 고정 스케줄 ID`);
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
	},

	/**
	 * 날짜 범위별 시간슬롯 조회 (자기관찰용)
	 */
	async getByDateRange(sessionId: string, startDate: Date, endDate: Date): Promise<TimeSlot[]> {
		const startDateStr = startDate.toISOString().split('T')[0]; // YYYY-MM-DD
		const endDateStr = endDate.toISOString().split('T')[0];

		const response = await fetch(
			`/api/time-management/time-slots?sessionId=${sessionId}&startDate=${startDateStr}&endDate=${endDateStr}`,
			{
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
				},
			}
		);

		if (!response.ok) {
			throw new Error(`HTTP error! status: ${response.status}`);
		}

		const data = await response.json();
		return data.data || [];
	}
};