import { useState } from 'react';
import * as Sentry from '@sentry/react';
import { useMutation } from '@tanstack/react-query';
import reportApiError from '@/utils/reportApiError';
import type { GetAccountSubscriptionResponse } from '../types';
import { getRetentionErrorCode, getRetentionErrorMessage, getRetentionErrorReason, isUnconfirmed } from '../utils/retentionError';
import useRefreshActivePlan from './useRefreshActivePlan';

export const RETENTION_ACTION_KEY = ['retention-action'];

interface Options<Variables, Result> {
    operation: string;
    request: (variables: Variables) => Promise<Result>;
    isUpdated: (subscription: GetAccountSubscriptionResponse['subscription'], plan: GetAccountSubscriptionResponse) => boolean;
    /**
     * The refusal that means an earlier unconfirmed attempt was applied, and that attempt's result.
     * `matches` narrows it when the code alone is shared with other refusals.
     */
    alreadyDone?: { code: string; matches?: (error: unknown) => boolean; toResult: (variables: Variables) => Result };
}

/** A billing change whose outcome is never left in doubt: see `isUnconfirmed` and `alreadyDone`. */
export default function useRetentionAction<Variables, Result>({
    operation,
    request,
    isUpdated,
    alreadyDone,
}: Options<Variables, Result>) {
    const refreshActivePlan = useRefreshActivePlan();
    const [unconfirmed, setUnconfirmed] = useState<{ variables: Variables } | null>(null);

    const { mutate, isPending, error, reset: resetMutation } = useMutation({
        mutationKey: RETENTION_ACTION_KEY,
        // The default parks the request while offline and sends it on reconnect, without a new click.
        networkMode: 'always',
        mutationFn: async (variables: Variables) => {
            try {
                return await request(variables);
            } catch (requestError) {
                reportApiError(requestError, { feature: 'retention', operation });
                if (
                    unconfirmed &&
                    alreadyDone &&
                    getRetentionErrorCode(requestError) === alreadyDone.code &&
                    (alreadyDone.matches?.(requestError) ?? true)
                ) {
                    return alreadyDone.toResult(unconfirmed.variables);
                }
                if (isUnconfirmed(requestError)) setUnconfirmed({ variables });
                throw requestError;
            }
        },
        onSuccess: () => {
            void refreshActivePlan(isUpdated).then((updated) => {
                if (!updated) Sentry.captureMessage(`[retention] Plan not updated after ${operation}`, 'warning');
            });
        },
        onError: (mutationError) => {
            if (isUnconfirmed(mutationError)) void refreshActivePlan(isUpdated);
        },
    });

    return {
        run: mutate,
        isPending,
        /** An attempt may have been applied: retry it as it was, don't let its inputs change. */
        hasUnconfirmedAttempt: !!unconfirmed,
        errorCode: error ? getRetentionErrorCode(error) : undefined,
        errorReason: error ? getRetentionErrorReason(error) : undefined,
        errorMessage: error ? getRetentionErrorMessage(error) : null,
        /** Forget the last error and any unconfirmed attempt: only once nothing can have been applied. */
        reset: () => {
            setUnconfirmed(null);
            resetMutation();
        },
    };
}
