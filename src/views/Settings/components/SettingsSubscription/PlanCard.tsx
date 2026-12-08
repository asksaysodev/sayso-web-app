import { Card } from '@/components/ds/Card';
import { Button } from '@/components/ds/Button';
import useStripeUpgrade from '@/views/Subscription/hooks/useStripeUpgrade';
import PlanUsage from './PlanUsage';
import { intervalOf } from './planState';
import {
    type ActiveSubscription,
    allowanceHours,
    formatBillingDate,
    formatCents,
    formatPriceWithInterval,
    intervalLabel,
    planStatus,
} from './utils';

interface Props {
    subscription: ActiveSubscription;
    onSwitchToAnnual: () => void;
}

export default function PlanCard({ subscription, onSwitchToAnnual }: Props) {
    const { mutateUpgradeTrialSubscription, isPendingUpgradeTrialSubscription } = useStripeUpgrade();

    const isTrialing = subscription.status === 'trialing';
    const isPartnerFunded = !!subscription.isPartnerFunded;
    const status = planStatus(subscription);

    const renewalDate = subscription.billing?.period?.end
        ? formatBillingDate(subscription.billing.period.end)
        : '';

    const planMinutes = (isTrialing ? subscription.includedMinutes?.trial : subscription.includedMinutes?.plan) ?? 0;
    const interval = intervalOf(subscription);
    const billingPeriod = intervalLabel(interval);
    const priceInCents = subscription.price?.priceInCents ?? null;
    const showPrice = priceInCents !== null && !isTrialing && !isPartnerFunded && subscription.status !== 'canceled';
    const annualSwitch = subscription.annualSwitch;
    const yearlySavingsInCents =
        annualSwitch?.eligible && annualSwitch.yearlySavingsInCents ? annualSwitch.yearlySavingsInCents : null;

    const footnote = (() => {
        if (isPartnerFunded) {
            return subscription.partnerName
                ? `Your subscription is paid by ${subscription.partnerName}.`
                : 'Your subscription is paid by your partner organization.';
        }
        if (!renewalDate) return null;
        if (subscription.status === 'canceled') return `You can continue using Sayso until ${renewalDate}.`;
        if (billingPeriod && !isTrialing) return `${billingPeriod} plan renews ${renewalDate}.`;
        return `Your subscription renews on ${renewalDate}.`;
    })();

    return (
        <Card className='subscription-card plan-card'>
            <div className='plan-card__summary'>
                <div className='plan-card__top'>
                    <div className='plan-card__name'>
                        <h2>{subscription.name}</h2>
                        <span className='plan-card__status'>
                            <span className={`plan-card__status-dot plan-card__status-dot--${status.tone}`} aria-hidden />
                            {status.label}
                        </span>
                    </div>
                    {showPrice && (
                        <p className='plan-card__price'>
                            {formatPriceWithInterval(priceInCents / 100, interval)}
                        </p>
                    )}
                </div>
                <p className='plan-card__meta'>
                    {[billingPeriod, `${allowanceHours(planMinutes)} hours / month`].filter(Boolean).join(' · ')}
                </p>
                {isTrialing && (
                    <p className='plan-card__meta'>180 free trial minutes, then 1800 minutes included.</p>
                )}
                {(footnote || isTrialing || yearlySavingsInCents !== null) && (
                    <div className='plan-card__footer'>
                        {footnote && <p className='plan-card__meta'>{footnote}</p>}
                        {isTrialing && (
                            <Button
                                variant='secondary'
                                size='sm'
                                onClick={() => mutateUpgradeTrialSubscription()}
                                loading={isPendingUpgradeTrialSubscription}
                            >
                                Upgrade to paid account
                            </Button>
                        )}
                        {yearlySavingsInCents !== null && (
                            <Button className='plan-card__annual-switch' onClick={onSwitchToAnnual}>
                                Switch to annual · Save {formatCents(yearlySavingsInCents)}/yr
                            </Button>
                        )}
                    </div>
                )}
            </div>
            <PlanUsage />
        </Card>
    );
}
