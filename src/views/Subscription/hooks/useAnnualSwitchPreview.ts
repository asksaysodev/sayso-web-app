import { useEffect } from 'react';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import reportApiError from '@/utils/reportApiError';
import getAnnualSwitchPreview from '../services/getAnnualSwitchPreview';

/** A 4xx (not eligible, no billing access, rate limited) won't change on a retry. */
const isRefusal = (error: unknown) => axios.isAxiosError(error) && !!error.response && error.response.status < 500;

/**
 * Fetched fresh every time the sheet opens, then left alone so the amounts the user confirms don't
 * shift under them. Without a card it refetches on focus, to pick up one added in the billing portal
 * tab. `enabled` turns it off once the switch went through: the server would now refuse.
 */
export default function useAnnualSwitchPreview({ enabled }: { enabled: boolean }) {
    const query = useQuery({
        queryKey: ['annual-switch-preview'],
        queryFn: getAnnualSwitchPreview,
        enabled,
        staleTime: 0,
        gcTime: 0,
        retry: (failureCount, error) => failureCount < 1 && !isRefusal(error),
        networkMode: 'always',
        refetchOnWindowFocus: (query) => !query.state.data?.paymentMethod,
        refetchOnReconnect: false,
    });
    const { error } = query;

    useEffect(() => {
        if (error) reportApiError(error, { feature: 'retention', operation: 'getAnnualSwitchPreview' });
    }, [error]);

    return query;
}
