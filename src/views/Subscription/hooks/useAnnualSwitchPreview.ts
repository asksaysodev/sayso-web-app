import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import reportApiError from '@/utils/reportApiError';
import getAnnualSwitchPreview from '../services/getAnnualSwitchPreview';

/**
 * Fetched fresh every time the sheet opens, then left alone so the amounts the user confirms don't
 * shift under them. `enabled` turns it off once the switch went through: the server would now refuse.
 */
export default function useAnnualSwitchPreview({ enabled }: { enabled: boolean }) {
    const query = useQuery({
        queryKey: ['annual-switch-preview'],
        queryFn: getAnnualSwitchPreview,
        enabled,
        staleTime: 0,
        gcTime: 0,
        retry: 1,
        networkMode: 'always',
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
    const { error } = query;

    useEffect(() => {
        if (error) reportApiError(error, { feature: 'retention', operation: 'getAnnualSwitchPreview' });
    }, [error]);

    return query;
}
