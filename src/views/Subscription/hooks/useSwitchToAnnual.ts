import switchToAnnual from '../services/switchToAnnual';
import type { AnnualSwitchPreview, GetAccountSubscriptionResponse, SwitchToAnnualRequest, SwitchToAnnualResponse } from '../types';
import { getRetentionErrorReason } from '../utils/retentionError';
import useRetentionAction from './useRetentionAction';

interface Options {
    /** The plan as it was when the sheet opened: the switch is done once a new invoice is in. */
    snapshot: GetAccountSubscriptionResponse;
    preview: AnnualSwitchPreview | undefined;
}

/**
 * Billing history comes from the `invoice.paid` webhook, which writes the invoice last, so the plan
 * is only up to date once it lists an invoice the snapshot didn't have.
 */
export default function useSwitchToAnnual({ snapshot, preview }: Options) {
    const knownInvoices = new Set(snapshot.invoices.map((invoice) => invoice.id));
    return useRetentionAction<SwitchToAnnualRequest, SwitchToAnnualResponse>({
        operation: 'switchToAnnual',
        request: switchToAnnual,
        isUpdated: (subscription, plan) =>
            subscription.billing.cycle === 'year' && plan.invoices.some((invoice) => !knownInvoices.has(invoice.id)),
        alreadyDone: {
            code: 'not_eligible',
            matches: (error) => getRetentionErrorReason(error) === 'already_annual',
            toResult: () => ({
                interval: 'year',
                priceInCents: preview?.annualPriceInCents ?? 0,
                currency: preview?.currency ?? null,
                includedMinutes: preview?.includedMinutes ?? 0,
                period: { start: preview?.newPeriodStart ?? null, end: preview?.newPeriodEnd ?? null },
                amountPaidInCents: null,
            }),
        },
    });
}
