import { useEffect, useEffectEvent, useState } from 'react';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/context/ToastContext';
import getApiErrorMessage from '@/utils/getApiErrorMessage';
import useAnnualSwitchPreview from '@/views/Subscription/hooks/useAnnualSwitchPreview';
import useSwitchToAnnual from '@/views/Subscription/hooks/useSwitchToAnnual';
import type { AnnualSwitchPreview, GetAccountSubscriptionResponse, SwitchToAnnualResponse } from '@/views/Subscription/types';
import { getRetentionErrorCode, getRetentionErrorReason } from '@/views/Subscription/utils/retentionError';
import type { ActiveSubscription } from '../utils';
import AnnualSwitchBlocked from './AnnualSwitchBlocked';
import AnnualSwitchConfirm from './AnnualSwitchConfirm';
import AnnualSwitchFailed from './AnnualSwitchFailed';
import AnnualSwitchLoading from './AnnualSwitchLoading';
import AnnualSwitchPending from './AnnualSwitchPending';
import AnnualSwitchPreviewError from './AnnualSwitchPreviewError';
import AnnualSwitchSuccess from './AnnualSwitchSuccess';

interface Props {
    subscription: ActiveSubscription;
    onClose: () => void;
}

const PAYMENT_ERRORS = ['PAYMENT_FAILED', 'PAYMENT_ACTION_REQUIRED'];
const INELIGIBLE_MESSAGE = 'Your subscription can no longer switch to annual billing.';

const isForbidden = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 403;

export default function AnnualSwitchFlow({ subscription, onClose }: Props) {
    const queryClient = useQueryClient();
    const { showToast } = useToast();
    const [snapshot] = useState<GetAccountSubscriptionResponse>(
        () => queryClient.getQueryData<GetAccountSubscriptionResponse>(['active-plan']) ?? { subscription, invoices: [] },
    );
    const [result, setResult] = useState<SwitchToAnnualResponse | null>(null);
    const [isPriceUpdated, setIsPriceUpdated] = useState(false);
    /** The amount on screen when the billing portal was opened; null while it hasn't been. */
    const [quoteBeforePortal, setQuoteBeforePortal] = useState<Pick<AnnualSwitchPreview, 'dueTodayInCents'> | null>(null);
    const preview = useAnnualSwitchPreview({ enabled: !result, isPortalOpened: !!quoteBeforePortal });
    const switchAction = useSwitchToAnnual({ snapshot, preview: preview.data });

    const closeIneligible = (error: unknown) => {
        const isAlreadyAnnual = getRetentionErrorReason(error) === 'already_annual';
        showToast(isAlreadyAnnual ? 'success' : 'error', getApiErrorMessage(error, INELIGIBLE_MESSAGE));
        void queryClient.invalidateQueries({ queryKey: ['active-plan'] });
        onClose();
    };

    const onPreviewError = useEffectEvent((error: unknown) => {
        if (getRetentionErrorCode(error) === 'not_eligible') closeIneligible(error);
    });
    const previewError = preview.error;
    useEffect(() => {
        if (previewError) onPreviewError(previewError);
    }, [previewError]);

    const requote = () => {
        switchAction.reset();
        void preview.refetch();
    };

    const confirm = () => {
        if (!preview.data) return;
        switchAction.run(
            { prorationDate: preview.data.prorationDate },
            {
                onSuccess: setResult,
                onError: (error) => {
                    const code = getRetentionErrorCode(error);
                    if (code === 'not_eligible') {
                        closeIneligible(error);
                    } else if (code === 'preview_expired') {
                        setIsPriceUpdated(true);
                        requote();
                    }
                },
            },
        );
    };

    if (result) {
        return <AnnualSwitchSuccess subscription={snapshot.subscription} preview={preview.data} result={result} onClose={onClose} />;
    }
    if (switchAction.isPending && preview.data) return <AnnualSwitchPending preview={preview.data} />;
    if (switchAction.errorCode && PAYMENT_ERRORS.includes(switchAction.errorCode)) {
        return (
            <AnnualSwitchFailed
                actionRequiredMessage={switchAction.errorCode === 'PAYMENT_ACTION_REQUIRED' ? switchAction.errorMessage : null}
                onRetry={() => {
                    setIsPriceUpdated(false);
                    setQuoteBeforePortal(null);
                    requote();
                }}
            />
        );
    }
    const previewRetry = <AnnualSwitchPreviewError isRetrying={preview.isFetching} onRetry={() => void preview.refetch()} />;
    if (isForbidden(previewError)) {
        return <AnnualSwitchBlocked message={getApiErrorMessage(previewError, INELIGIBLE_MESSAGE)} onClose={onClose} />;
    }
    if (preview.data && preview.isError) return previewRetry;
    if (preview.data) {
        const { dueTodayInCents } = preview.data;
        const isPriceChangedSincePortal = !!quoteBeforePortal && quoteBeforePortal.dueTodayInCents !== dueTodayInCents;
        return (
            <AnnualSwitchConfirm
                subscription={snapshot.subscription}
                preview={preview.data}
                isPriceUpdated={isPriceUpdated || isPriceChangedSincePortal}
                isRefreshing={preview.isFetching}
                errorMessage={switchAction.errorMessage}
                onConfirm={confirm}
                onManageBilling={() => setQuoteBeforePortal({ dueTodayInCents })}
                onCancel={onClose}
            />
        );
    }
    if (preview.isPending || getRetentionErrorCode(previewError) === 'not_eligible') return <AnnualSwitchLoading />;
    return previewRetry;
}
