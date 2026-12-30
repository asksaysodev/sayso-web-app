import type { IncludedFeature, PricingPlan } from '@/views/Subscription/types';

export interface TierFeatureLine {
    text: string;
    /** "Everything in <previous plan>". */
    highlighted?: boolean;
}

/** Card copy per feature key, in display order. What each plan includes comes from the API. */
const FEATURE_COPY: Record<string, (feature: IncludedFeature) => string> = {
    cue: () => 'Cue: live guidance',
    playbooks: () => 'Playbook: your scripts on screen',
    smart_capture: () => 'Smart Capture: automatic call notes',
    pulse: () => 'Pulse: live market data',
    map: ({ monthlyLimit }) => (monthlyLimit ? `Map: ${monthlyLimit} searches / month` : 'Map: market map'),
};

/**
 * Feature lines for a Core / Pro / Elite card. When the plan has everything the cheaper one has,
 * those collapse into "Everything in <cheaper plan>" and only the additions are listed.
 */
export default function getTierFeatures(plan: PricingPlan, previousPlan?: PricingPlan): TierFeatureLine[] {
    const included = plan.includedFeatures ?? [];
    const includedKeys = new Set(included.map((feature) => feature.key));
    const previousKeys = new Set((previousPlan?.includedFeatures ?? []).map((feature) => feature.key));
    const extendsPrevious = previousKeys.size > 0 && [...previousKeys].every((key) => includedKeys.has(key));

    const lines: TierFeatureLine[] = extendsPrevious
        ? [{ text: `Everything in ${previousPlan?.name}`, highlighted: true }]
        : [];

    for (const [key, getCopy] of Object.entries(FEATURE_COPY)) {
        const feature = included.find((item) => item.key === key);
        if (!feature || (extendsPrevious && previousKeys.has(key))) continue;
        lines.push({ text: getCopy(feature) });
    }
    return lines;
}
