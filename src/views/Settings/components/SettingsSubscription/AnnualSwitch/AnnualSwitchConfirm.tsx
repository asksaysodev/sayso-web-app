import { Button } from '@/components/ds/Button';
import type { AnnualSwitchPreview } from '@/views/Subscription/types';
import Notice from '../RetentionFlow/Notice';
import StepHeading from '../RetentionFlow/StepHeading';
import StepLayout from '../RetentionFlow/StepLayout';
import { type ActiveSubscription, allowanceHours, formatBillingDate, formatCents } from '../utils';
import AnnualSwitchPaymentMethod from './AnnualSwitchPaymentMethod';
import AnnualSwitchPlanCompare from './AnnualSwitchPlanCompare';
import AnnualSwitchTotals from './AnnualSwitchTotals';
import './AnnualSwitchConfirm.css';

interface Props {
    subscription: ActiveSubscription;
    preview: AnnualSwitchPreview;
    isPriceUpdated: boolean;
    isRefreshing: boolean;
    errorMessage: string | null;
    onConfirm: () => void;
    onManageBilling: () => void;
    onCancel: () => void;
}

export default function AnnualSwitchConfirm({
    subscription,
    preview,
    isPriceUpdated,
    isRefreshing,
    errorMessage,
    onConfirm,
    onManageBilling,
    onCancel,
}: Props) {
    const { dueTodayInCents, newPeriodEnd } = preview;
    const isMissingCard = !preview.paymentMethod && !!dueTodayInCents;
    const confirmLabel = () => {
        if (errorMessage) return 'Try again';
        return dueTodayInCents ? `Switch & pay ${formatCents(dueTodayInCents)}` : 'Switch to annual';
    };

    return (
        <StepLayout
            isCompact
            errorMessage={errorMessage}
            footer={
                <div className='annual-switch-confirm__actions'>
                    <Button variant='secondary' onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm} disabled={isRefreshing || isMissingCard}>
                        {confirmLabel()}
                    </Button>
                </div>
            }
        >
            <StepHeading
                title='Switch to annual billing?'
                description='Keep your plan and pay yearly. Your unused days reduce today’s charge.'
            />
            <AnnualSwitchPlanCompare
                planName={subscription.name}
                monthlyPriceInCents={subscription.price?.priceInCents ?? null}
                annualPriceInCents={preview.annualPriceInCents}
            />
            <AnnualSwitchTotals
                annualPriceInCents={preview.annualPriceInCents}
                creditInCents={preview.creditInCents}
                dueTodayInCents={dueTodayInCents}
            />
            {isPriceUpdated && (
                <Notice tone='primary' role='status'>
                    Your price was updated. Review the new amount before you confirm.
                </Notice>
            )}
            {preview.discountEndsOnSwitch && (
                <Notice tone='warning'>
                    Your current promotion ends when you switch. Annual plans are billed at full price.
                </Notice>
            )}
            <div className='annual-switch-confirm__terms'>
                {newPeriodEnd && (
                    <p>Your annual billing cycle starts today and renews on {formatBillingDate(newPeriodEnd)}.</p>
                )}
                <p>Your available hours reset to {allowanceHours(preview.includedMinutes)} today.</p>
            </div>
            <AnnualSwitchPaymentMethod paymentMethod={preview.paymentMethod} onManageBilling={onManageBilling} />
            <p className='annual-switch-confirm__support'>To switch back to monthly billing, contact support.</p>
        </StepLayout>
    );
}
