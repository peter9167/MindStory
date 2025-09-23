import type {
	FixedScheduleSettings,
	FixedScheduleSettingsBatchOperationResponse
} from '@/types/time-management';

//===========================================
// 기본 항목 생성 함수
//===========================================
export const createDefaultFixedScheduleSettings = (): FixedScheduleSettings => ({
	id: `temp-${Date.now()}`,
	userId: '',
	sessionId: '',
	name: '',
	startDate: new Date(),
	endDate: new Date(),
	createdAt: new Date(),
	updatedAt: new Date(),
	timeSlots: []
});

//===========================================
// 검증 함수
//===========================================
export const validateFixedScheduleSettings = (items: FixedScheduleSettings[]) => {
	const hasData = items.length > 0;

	if (!hasData) {
		return {
			hasData: false,
			isValid: false,
			missingItems: ['고정 스케줄 설정이 없습니다']
		};
	}

	const missingItems: string[] = [];
	let isValid = true;

	items.forEach((item, index) => {
		if (!item.name?.trim()) {
			missingItems.push(`${index + 1}번째 스케줄의 이름`);
			isValid = false;
		}
		if (!item.startDate) {
			missingItems.push(`${index + 1}번째 스케줄의 시작일`);
			isValid = false;
		}
		if (!item.endDate) {
			missingItems.push(`${index + 1}번째 스케줄의 종료일`);
			isValid = false;
		}
	});

	return {
		hasData,
		isValid,
		missingItems
	};
};

const API_BASE = '/api/time-management/fixed-schedule-settings';

export const fixedScheduleSettingsApi = {
	/**
	 * 고정 스케줄 설정 배치 저장 (StudyStatusSection 패턴과 동일)
	 */
	async batch(request: { sessionId: string; operations: any }): Promise<FixedScheduleSettingsBatchOperationResponse> {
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
			console.error('Fixed schedule settings batch error:', error);
			throw error;
		}
	},

	/**
	 * 세션별 고정 스케줄 설정 전체 조회
	 */
	async getAll(sessionId: string): Promise<FixedScheduleSettings[]> {
		return fixedScheduleSettingsApi.getBySession(sessionId);
	},

	/**
	 * 세션별 고정 스케줄 설정 조회
	 */
	async getBySession(sessionId: string): Promise<FixedScheduleSettings[]> {
		const response = await fetch(`${API_BASE}?sessionId=${sessionId}`, {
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