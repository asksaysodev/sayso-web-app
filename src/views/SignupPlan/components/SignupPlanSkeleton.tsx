import clsx from 'clsx';

/** Feature lines on the Core, Pro and Elite cards. */
const TIER_FEATURE_ROWS = [3, 4, 3];

function TierCardSkeleton({ featureRows, isPopular }: { featureRows: number; isPopular: boolean }) {
    return (
        <div className={clsx('signupPlanCard signupTierCard', isPopular && 'signupPlanSkeletonCard--popular')}>
            <div className="signupTierHeader">
                <div className="skeleton signupPlanSkeletonName" />
                <div className="skeleton signupPlanSkeletonDescription" />
            </div>

            <div className="signupPlanPriceBlock">
                <div className="skeleton signupPlanSkeletonPrice" />
                <div className="skeleton signupPlanSkeletonPriceSub" />
            </div>

            <div className="skeleton signupPlanSkeletonCta" />

            <div className="signupTierFeatures">
                {Array.from({ length: featureRows }, (_, index) => (
                    <div key={index} className="skeleton signupPlanSkeletonFeature" />
                ))}
            </div>
        </div>
    );
}

/** Older catalog's card. */
function PlanCardSkeleton() {
    return (
        <div className="signupPlanCard">
            <div className="signupPlanCardContent">
                <div className="signupPlanCardHeading">
                    <div className="skeleton signupPlanSkeletonIcon" />
                    <div className="skeleton signupPlanSkeletonName" />
                </div>

                <div className="signupPlanCardBody">
                    <div className="signupPlanPriceBlock">
                        <div className="skeleton signupPlanSkeletonPrice" />
                        <div className="skeleton signupPlanSkeletonPriceSub" />
                    </div>
                    <div className="skeleton signupPlanSkeletonChip" />
                    <div className="skeleton signupPlanSkeletonCta" />
                </div>

                <div className="signupPlanIncluded">
                    <div className="skeleton signupPlanSkeletonIncluded" />
                </div>
            </div>
        </div>
    );
}

interface Props {
    /** Core / Pro / Elite layout: three cards with their features. */
    isTiers?: boolean;
}

/**
 * Loading state for the plan view: billing toggle, plan cards and skip button, built on the real
 * card shells so the skeleton has the same footprint as the loaded page.
 */
export default function SignupPlanSkeleton({ isTiers = false }: Props) {
    return (
        <div className="signupPlan" role="status" aria-label="Loading plans">
            <div className="signupPlanToolbar">
                <div className="skeleton signupPlanSkeletonToggle" />
            </div>
            {isTiers ? (
                <div className="signupPlanCards signupPlanCards--tiers">
                    {TIER_FEATURE_ROWS.map((featureRows, index) => (
                        <TierCardSkeleton key={index} featureRows={featureRows} isPopular={index === 1} />
                    ))}
                </div>
            ) : (
                <div className="signupPlanCards">
                    <PlanCardSkeleton />
                    <PlanCardSkeleton />
                </div>
            )}
            <div className="signupPlanSkeletonSkip" />
        </div>
    );
}
