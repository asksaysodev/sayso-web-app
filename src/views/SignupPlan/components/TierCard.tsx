import clsx from 'clsx';
import { Check } from 'lucide-react';

import { Button } from '@/components/ds/Button';
import centsToDollars from '@/utils/formatters/centsToDollars';
import formatMinutesToHours from '@/utils/formatters/formatMinutesToHours';
import formatPrice from '@/utils/formatters/formatPrice';
import { BillingInterval, BillingIntervalEnum, PricingPlan } from '@/views/Subscription/types';

import getTierFeatures from '../utils/getTierFeatures';
import RollingPrice from './RollingPrice';

interface Props {
    plan: PricingPlan;
    /** The next cheaper plan, for the "Everything in ..." line. */
    previousPlan?: PricingPlan;
    billingInterval: BillingInterval;
    hasReferralDiscount: boolean;
    onCheckout: (stripePriceId: string) => void;
    /** Price whose checkout is opening: its button shows the spinner, the rest are disabled. */
    pendingPriceId: string | null;
    disabled: boolean;
}

/** Core / Pro / Elite card (SAYSO-974). Prices, hours and included features come from the API. */
export default function TierCard({
    plan,
    previousPlan,
    billingInterval,
    hasReferralDiscount,
    onCheckout,
    pendingPriceId,
    disabled,
}: Props) {
    const option = plan.pricingOptions.find((item) => item.interval === billingInterval);
    if (!option) return null;

    const isYearly = billingInterval === BillingIntervalEnum.YEAR;
    const basePrice = centsToDollars(option.priceInCents);
    // The discount comes from the server (Stripe coupon amount_off), never hardcoded.
    const discount = hasReferralDiscount ? option.discountInCents / 100 : 0;
    const finalPrice = Math.max(0, basePrice - discount);
    // Yearly shows the monthly equivalent, rounded up to whole dollars.
    const perMonth = (amount: number) => formatPrice(isYearly ? Math.ceil(Math.round((amount / 12) * 100) / 100) : amount);

    // The referral coupon comes off the first bill only (Stripe duration `once`), so say what follows.
    const billing = discount > 0
        ? `First ${isYearly ? 'year' : 'month'} $${formatPrice(finalPrice)}, then $${formatPrice(basePrice)}/${isYearly ? 'year' : 'month'}`
        : isYearly ? `$${formatPrice(basePrice)} billed yearly` : 'Billed monthly';

    const hours = formatMinutesToHours(option.includedMinutesPerMonth);

    return (
        <article className={clsx('signupPlanCard signupTierCard', plan.popular && 'signupTierCard--popular')}>
            <header className="signupTierHeader">
                <div className="signupTierHeading">
                    <h2 className="signupPlanCardName">{plan.name}</h2>
                    {plan.popular && <span className="signupTierPopular">Most popular</span>}
                </div>
                <p className="signupTierDescription">{plan.description}</p>
            </header>

            <div className="signupPlanPriceBlock">
                <div className="signupPlanPriceRow">
                    <RollingPrice className="signupPlanPriceAmount" value={perMonth(finalPrice)} />
                    <span className="signupPlanPricePeriod">/month</span>
                    {discount > 0 && (
                        <span className="signupPlanPriceStrike" aria-label={`was $${perMonth(basePrice)}`}>
                            ${perMonth(basePrice)}
                        </span>
                    )}
                </div>
                <p className="signupPlanPriceSub">{billing}</p>
            </div>

            <Button
                variant={plan.popular ? 'primary' : 'secondary'}
                className="signupPlanCta"
                loading={pendingPriceId === option.stripePriceId}
                disabled={disabled || pendingPriceId !== null}
                onClick={() => onCheckout(option.stripePriceId)}
            >
                Choose {plan.name}
            </Button>

            <ul className="signupTierFeatures">
                {[{ text: `${hours} conversation hours / month` }, ...getTierFeatures(plan, previousPlan)].map((line) => (
                    <li key={line.text} className="signupTierFeature">
                        <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span className={clsx('highlighted' in line && line.highlighted && 'signupTierFeatureStrong')}>{line.text}</span>
                    </li>
                ))}
            </ul>
        </article>
    );
}
