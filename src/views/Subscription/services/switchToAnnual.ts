import apiClient from '@/config/axios';
import type { SwitchToAnnualRequest, SwitchToAnnualResponse } from '../types';
import { RETENTION_ACTION_CONFIG } from './retentionRequest';

export default async function switchToAnnual(request: SwitchToAnnualRequest): Promise<SwitchToAnnualResponse> {
    const response = await apiClient.post('/company/subscription/annual-switch', request, RETENTION_ACTION_CONFIG);
    if (!response?.data) {
        throw new Error('Failed to switch to annual billing');
    }
    return response.data;
}
