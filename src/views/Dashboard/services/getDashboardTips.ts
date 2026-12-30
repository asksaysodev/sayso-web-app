import apiClient from '@/config/axios';
import type { DashboardRequestParams, DashboardTips } from '../types';

export default async function getDashboardTips(params: DashboardRequestParams): Promise<DashboardTips> {
    const response = await apiClient.get<DashboardTips>('/dashboard/tips', {
        params,
        // New tips are generated inside this request and take about 16 s (SAYSO-965).
        timeout: 60_000,
        skipTimeoutRetry: true,
    });
    return response.data;
}
