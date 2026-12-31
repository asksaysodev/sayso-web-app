import { type ReactNode, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, X } from 'lucide-react';

import AuthLayout from '@/components/layouts/AuthLayout';
import { SignupProgress } from '@/components/auth/SignupProgress';
import { SkipButton } from '@/components/auth/SkipButton';
import { SegmentedControl } from '@/components/ds/SegmentedControl';
import { useAuth } from '@/context/AuthContext';
import { isOptimisticSignupActive, useOptimisticSignupStore } from '@/store/optimisticSignupStore';
import { hasReferralCookie } from '@/services/referralRocket';
import type { AccountType } from '@/utils/accountTypeChoice';
import useHasSubscription from '@/hooks/useHasSubscription';
import useSignOut from '@/hooks/useSignOut';
import { subscriptionPlansQuery } from '@/views/Subscription/services/getSubscriptionPlans';
import useStripeCheckout from '@/views/Subscription/hooks/useStripeCheckout';
import { BillingInterval, BillingIntervalEnum } from '@/views/Subscription/types';

import PlanCard from './components/PlanCard';
import SignupPlanSkeleton from './components/SignupPlanSkeleton';
import SpecialPricingBanner from './components/SpecialPricingBanner';
import SwappingText from './components/SwappingText';
import TierCard from './components/TierCard';
import useAccountType from './hooks/useAccountType';
import './SignupPlan.css';

/** Core / Pro / Elite: how the "Select the plan …" title ends per account type, and the link to the other type's plans. */
const TIER_HEADINGS: Record<AccountType, { titleEnd: string; prompt: string; link: string; other: AccountType }> = {
    team: {
        titleEnd: 'for your team',
        prompt: 'Just for you?',
        link: 'See individual plans',
        other: 'individual',
    },
    individual: {
        titleEnd: 'for you',
        prompt: 'Buying for a team?',
        link: 'See team plans',
        other: 'team',
    },
};

const getBillingItems = (saveLabel: string): { value: BillingInterval; label: ReactNode }[] => [
    { value: BillingIntervalEnum.MONTH, label: 'Monthly' },
    {
        value: BillingIntervalEnum.YEAR,
        label: (
            <>
                Annually
                <span className="signupPlanSave">{saveLabel}</span>
            </>
        ),
    },
];

const BILLING_ITEMS = getBillingItems('Save up to 30%');
const TIER_BILLING_ITEMS = getBillingItems('Save 20%');

/** Sign-up step 2 (SAYSO-563): the single pricing view, rendered at /signup/plan. */
export default function SignupPlan() {
    const [pickedBillingTab, setPickedBillingTab] = useState<BillingInterval | null>(null);
    const { attributionPending, globalUser } = useAuth();
    const { signOut, isSigningOut } = useSignOut();
    const hasSubscription = useHasSubscription();
    const navigate = useNavigate();
    // Optimistic sign-up (useOptimisticSignupStore): this view can render before the account
    // exists. Checkout, skip and sign-out all need it, so they wait for the account.
    const optimisticSignupStatus = useOptimisticSignupStore((state) => state.status);
    // Also waits for referral attribution: the server applies the referee coupon from
    // account.referral_code_used when the checkout session is created, so a checkout sent
    // before attribution lands would go out at full price.
    const isAccountReady = !!globalUser && optimisticSignupStatus !== 'pending' && !attributionPending;
    // Arrived straight from the sign-up form: play the step hand-off (view enters, progress
    // advances). Read once at mount, so a reload or a visit from the dashboard doesn't replay it.
    const [arrivedFromSignup] = useState(() =>
        isOptimisticSignupActive(useOptimisticSignupStore.getState().status),
    );

    // Give users an exit from the pricing view (they have no nav here).
    const onSignOut = async () => {
        if (await signOut()) navigate('/login');
    };

    const [searchParams, setSearchParams] = useSearchParams();

    // Usually already cached by the /signup prefetch, so this renders straight away. That
    // prefetch was anonymous, so refetch in the background with the session (referral
    // discount, admin catalog): on mount, which the global staleTime would otherwise skip,
    // and again once an optimistic sign-up's account is ready, since it mounted with no session.
    const queryClient = useQueryClient();
    const { data: subscriptionPlans, isLoading: isLoadingSubscriptionPlans } = useQuery({
        ...subscriptionPlansQuery,
        refetchOnMount: 'always',
    });
    const refetchedForAccountRef = useRef(false);
    useEffect(() => {
        if (!arrivedFromSignup || !isAccountReady || refetchedForAccountRef.current) return;
        refetchedForAccountRef.current = true;
        void queryClient.invalidateQueries({ queryKey: ['subscription-plans'] });
    }, [arrivedFromSignup, isAccountReady, queryClient]);

    // Core / Pro / Elite (SAYSO-974). The server decides which catalog is on sale; the older
    // layout stays until the new pricing is switched on everywhere.
    const tierPlans = subscriptionPlans?.filter((plan) => plan.generation === 'tiers') ?? [];
    const isTiers = tierPlans.length > 0;
    const [accountType, setAccountType] = useAccountType();
    const visibleTiers = tierPlans.filter((plan) => plan.accountType === accountType);
    // While the plans load, the heading and skeleton already look as they will once they arrive.
    const isTierLayout = isTiers || isLoadingSubscriptionPlans;
    const heading = isTierLayout ? TIER_HEADINGS[accountType] : null;

    // Until the user picks an interval, default to yearly billing (the legacy catalog keeps
    // monthly). Set during render, not in an effect, so the toggle mounts already on the default
    // instead of animating over to it; and set once, so a later refetch with a different catalog
    // doesn't flip the interval under the user.
    const [defaultBillingTab, setDefaultBillingTab] = useState<BillingInterval | null>(null);
    if (defaultBillingTab === null && subscriptionPlans?.length) {
        const isYearlyDefault = isTiers || subscriptionPlans.some((plan) => plan.generation === 'new');
        setDefaultBillingTab(isYearlyDefault ? BillingIntervalEnum.YEAR : BillingIntervalEnum.MONTH);
    }
    const selectedBillingTab = pickedBillingTab ?? defaultBillingTab ?? BillingIntervalEnum.MONTH;

    const { mutateGetStripeCheckoutPageUrl, isPendingGetStripeCheckoutPageUrl } = useStripeCheckout({
        flow: 'signup',
    });

    // Stripe's cancel_url lands back here (?canceled=true): show a dismissible notice and
    // drop the param.
    const [showCanceledNotice, setShowCanceledNotice] = useState(() => searchParams.get('canceled') === 'true');
    useEffect(() => {
        if (searchParams.get('canceled') !== 'true') return;
        const next = new URLSearchParams(searchParams);
        next.delete('canceled');
        setSearchParams(next, { replace: true });
    }, [searchParams, setSearchParams]);

    // A referred sign-up skeletons from the start of the optimistic hand-off: signUp only turns
    // attributionPending on after sign-in, and until then the cards would show list prices
    // (then flash to the discount) with clickable CTAs. signUp sets attributionPending before
    // it resolves, so there's no gap between the two conditions.
    const isReferredSignupPending = optimisticSignupStatus === 'pending' && hasReferralCookie();
    const showLoader = isLoadingSubscriptionPlans || attributionPending || isReferredSignupPending;
    // The plans animate in when they replace the skeleton, and also when they come straight from the
    // sign-up form already cached: then just behind the page transition that brings in the cards.
    const [hasShownLoader, setHasShownLoader] = useState(showLoader);
    if (showLoader && !hasShownLoader) setHasShownLoader(true);

    // The toolbar is sticky on mobile; flag when it's pinned so it only gets a background then.
    // Pinned at top: 0 means it crosses the 1px-inset top edge and stops being fully visible.
    // The observer fires once, at that crossing, which can land while the toolbar is still a
    // sub-pixel above its pinned spot (top = 0.6px) and no later event follows, so compare
    // against the 1px edge, not 0.
    const toolbarRef = useRef<HTMLDivElement>(null);
    const [isToolbarStuck, setIsToolbarStuck] = useState(false);
    const showPlans = !showLoader;
    useEffect(() => {
        const toolbar = toolbarRef.current;
        if (!showPlans || !toolbar || typeof IntersectionObserver === 'undefined') return;
        const observer = new IntersectionObserver(
            ([entry]) => setIsToolbarStuck(entry.intersectionRatio < 1 && entry.boundingClientRect.top < 1),
            { rootMargin: '-1px 0px 0px 0px', threshold: [1] },
        );
        observer.observe(toolbar);
        return () => observer.disconnect();
    }, [showPlans]);

    const hasReferralDiscount = !!globalUser?.has_referral_discount && !hasSubscription;
    const hasDiscountedOption = !!subscriptionPlans?.some((plan) =>
        plan.pricingOptions?.some((option) => option.discountInCents > 0),
    );
    const showSpecialPricing = hasReferralDiscount && hasDiscountedOption;

    // A plan picked before the account exists is held and sent as soon as it does; its
    // button shows the usual checkout spinner meanwhile.
    const [queuedPriceId, setQueuedPriceId] = useState<string | null>(null);
    const sentQueuedPriceIdRef = useRef<string | null>(null);
    const [chosenPriceId, setChosenPriceId] = useState<string | null>(null);
    const onCheckout = (stripePriceId: string) => {
        setChosenPriceId(stripePriceId);
        if (isAccountReady) mutateGetStripeCheckoutPageUrl(stripePriceId);
        else setQueuedPriceId(stripePriceId);
    };
    useEffect(() => {
        if (!isAccountReady || !queuedPriceId || sentQueuedPriceIdRef.current === queuedPriceId) return;
        sentQueuedPriceIdRef.current = queuedPriceId;
        mutateGetStripeCheckoutPageUrl(queuedPriceId);
    }, [isAccountReady, queuedPriceId, mutateGetStripeCheckoutPageUrl]);
    const isCheckoutPending = isPendingGetStripeCheckoutPageUrl || (!!queuedPriceId && !isAccountReady);

    const signOutAction = (
        <button type="button" className="authLayoutTextLink" onClick={onSignOut} disabled={isSigningOut}>
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            Sign out
        </button>
    );

    return (
        <AuthLayout
            wide
            title={heading ? (
                <>
                    {/* SwappingText never wraps, so only the end is animated and mobile breaks before it. */}
                    Select the plan{' '}
                    <span className="signupPlanTitleEnd">
                        <SwappingText text={heading.titleEnd} />
                    </span>
                </>
            ) : 'Select your plan'}
            subtitle={heading && (
                <>
                    <span>{heading.prompt}</span>
                    {/* Locked while a checkout is on its way: it goes out with the plan already picked. */}
                    <button
                        type="button"
                        className="authLayoutTextLink"
                        onClick={() => setAccountType(heading.other)}
                        disabled={isCheckoutPending}
                    >
                        {heading.link}
                    </button>
                </>
            )}
            aside={<SignupProgress current="plan" animateFromPrevious={arrivedFromSignup} />}
            topBarProgress={<SignupProgress current="plan" variant="bar" animateFromPrevious={arrivedFromSignup} />}
            transition={arrivedFromSignup ? 'enter' : undefined}
            headerAction={isAccountReady ? signOutAction : undefined}
        >
            {showCanceledNotice && (
                <div className="signupPlanNotice" role="status">
                    <span>Payment canceled. You can pick a plan again.</span>
                    <button
                        type="button"
                        className="signupPlanNoticeClose"
                        aria-label="Dismiss"
                        onClick={() => setShowCanceledNotice(false)}
                    >
                        <X size={16} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                </div>
            )}
            {showLoader ? (
                <SignupPlanSkeleton isTiers={isTierLayout} />
            ) : (
                <div
                    className={clsx(
                        'signupPlan',
                        (hasShownLoader || arrivedFromSignup) && 'signupPlan--reveal',
                        !hasShownLoader && arrivedFromSignup && 'signupPlan--revealWithPage',
                    )}
                >
                    <div ref={toolbarRef} className={clsx('signupPlanToolbar', isToolbarStuck && 'signupPlanToolbar--stuck')}>
                        <SegmentedControl
                            aria-label="Billing interval"
                            items={isTiers ? TIER_BILLING_ITEMS : BILLING_ITEMS}
                            value={selectedBillingTab}
                            onChange={setPickedBillingTab}
                            disabled={isCheckoutPending}
                            animation="sayso-toggle-bounce-animation"
                        />
                    </div>
                    {/* Outside the toolbar so only the toggle sticks on mobile. */}
                    {showSpecialPricing && <SpecialPricingBanner />}
                    {isTiers ? (
                        <div className="signupPlanCards signupPlanCards--tiers">
                            {visibleTiers.map((plan, index) => (
                                <TierCard
                                    // By name, not id: Core stays Core between Individual and Team, so its price rolls.
                                    key={plan.name}
                                    plan={plan}
                                    previousPlan={visibleTiers[index - 1]}
                                    billingInterval={selectedBillingTab}
                                    hasReferralDiscount={hasReferralDiscount}
                                    onCheckout={onCheckout}
                                    pendingPriceId={isCheckoutPending ? chosenPriceId : null}
                                    disabled={hasSubscription}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="signupPlanCards">
                            {subscriptionPlans?.map((plan) =>
                                plan?.id ? (
                                    <PlanCard
                                        key={plan.id}
                                        plan={plan}
                                        selectedBillingTab={selectedBillingTab}
                                        onCheckout={onCheckout}
                                        isCheckoutPending={isCheckoutPending}
                                    />
                                ) : null,
                            )}
                        </div>
                    )}
                    <SkipButton disabled={!isAccountReady} onClick={() => navigate('/')}>
                        Skip subscription
                    </SkipButton>
                </div>
            )}
        </AuthLayout>
    );
}
