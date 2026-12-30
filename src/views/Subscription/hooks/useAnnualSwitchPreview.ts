import { useEffect } from 'react';
import axios from 'axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import reportApiError from '@/utils/reportApiError';
import getAnnualSwitchPreview from '../services/getAnnualSwitchPreview';
import { RETENTION_ACTION_KEY } from './useRetentionAction';

interface Options {
    enabled: boolean;
    /** The billing portal was opened from the sheet: the card may have changed. */
    isPortalOpened: boolean;
}

/** A 4xx (not eligible, no billing access, rate limited) won't change on a retry. */
const isRefusal = (error: unknown) => axios.isAxiosError(error) && !!error.response && error.response.status < 500;

/**
 * Fetched fresh every time the sheet opens, then left alone so the amounts the user confirms don't
 * shift under them. Without a card, or once the billing portal was opened, it refetches on focus to
 * pick up a card added or changed there; never while the switch is in flight. `enabled` turns it off
 * once the switch went through: the server would now refuse.
 */
export default function useAnnualSwitchPreview({ enabled, isPortalOpened }: Options) {
    const queryClient = useQueryClient();
    const query = useQuery({
        queryKey: ['annual-switch-preview'],
        queryFn: getAnnualSwitchPreview,
        enabled,
        staleTime: 0,
        gcTime: 0,
        retry: (failureCount, error) => failureCount < 1 && !isRefusal(error),
        networkMode: 'always',
        refetchOnWindowFocus: (query) =>
            (isPortalOpened || !query.state.data?.paymentMethod) &&
            !queryClient.isMutating({ mutationKey: RETENTION_ACTION_KEY }),
        refetchOnReconnect: false,
    });
    const { error } = query;

    useEffect(() => {
        if (error) reportApiError(error, { feature: 'retention', operation: 'getAnnualSwitchPreview' });
    }, [error]);

    return query;
}
