import apiClient from '@/config/axios';
import type { AnnualSwitchPreview } from '../types';

export default async function getAnnualSwitchPreview(): Promise<AnnualSwitchPreview> {
    const response = await apiClient.get('/company/subscription/annual-switch/preview', {
        skipRetry: true,
        timeout: 20_000,
    });
    if (!response?.data) {
        throw new Error('Failed to fetch the annual switch preview');
    }
    return response.data;
}
