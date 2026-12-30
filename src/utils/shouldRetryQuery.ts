import axios from 'axios';
import { isSuspendedTabTimeoutError } from './suspendedTabTimeout';

const MAX_RETRIES = 3;

export default function shouldRetryQuery(failureCount: number, error: unknown): boolean {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    if (status !== undefined && status >= 400 && status < 500) return false;
    if (axios.isAxiosError(error) && error.code === 'ECONNABORTED' && error.config?.skipTimeoutRetry
        && !isSuspendedTabTimeoutError(error)) return false;
    return failureCount < MAX_RETRIES;
}
