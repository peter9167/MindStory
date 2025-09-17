import type {
	FixedScheduleSettings,
	FixedScheduleSettingsBatchOperationResponse
} from '@/types/time-management';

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
		return this.getBySession(sessionId);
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