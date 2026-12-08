import { Button } from '@/components/ds/Button';
import type { AnnualSwitchPreview, SwitchToAnnualResponse } from '@/views/Subscription/types';
import SummaryRows from '../RetentionFlow/SummaryRows';
import { type ActiveSubscription, formatBillingDate, formatCents } from '../utils';
import AnnualSwitchStatus from './AnnualSwitchStatus';
import { allowanceHours } from './annualSwitchCopy';

interface Props {
    subscription: ActiveSubscription;
    preview: AnnualSwitchPreview | undefined;
    result: SwitchToAnnualResponse;
    onClose: () => void;
}

export default function AnnualSwitchSuccess({ subscription, preview, result, onClose }: Props) {
    const paidInCents = result.amountPaidInCents ? result.amountPaidInCents : preview?.dueTodayInCents ?? null;
    const renewsAt = result.period.end ?? preview?.newPeriodEnd ?? null;
    const hours = allowanceHours(result.includedMinutes || preview?.includedMinutes || 0);
    const hoursSentence = hours ? `Your ${hours} monthly hours are available now.` : '';
    const description = renewsAt
        ? `Your ${subscription.name} plan renews on ${formatBillingDate(renewsAt)}. ${hoursSentence}`
        : hoursSentence || 'Your plan is now billed yearly.';

    return (
        <AnnualSwitchStatus
            tone='success'
            title='You’re on annual billing'
            description={description.trim()}
            footer={<Button onClick={onClose} className='annual-switch-status__action'>Done</Button>}
        >
            <SummaryRows
                isBoxed
                rows={[
                    ...(paidInCents !== null ? [{ label: 'Paid today', value: formatCents(paidInCents) }] : []),
                    ...(renewsAt ? [{ label: 'Next annual renewal', value: formatBillingDate(renewsAt) }] : []),
                ]}
            />
            <p className='annual-switch-status__note'>Your invoice is available in Billing history.</p>
        </AnnualSwitchStatus>
    );
}
