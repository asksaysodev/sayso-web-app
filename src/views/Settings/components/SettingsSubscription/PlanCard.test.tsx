import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import PlanCard from './PlanCard';
import type { ActiveSubscription } from './utils';

// SAYSO-615: the switch-to-annual CTA shows only when the server says the plan is eligible.

vi.mock('@/views/Subscription/hooks/useStripeUpgrade', () => ({
    default: () => ({ mutateUpgradeTrialSubscription: vi.fn(), isPendingUpgradeTrialSubscription: false }),
}));
vi.mock('./PlanUsage', () => ({ default: () => null }));

afterEach(cleanup);

const subscription = (fields: Partial<ActiveSubscription> = {}): ActiveSubscription => ({
    plan: 'team',
    name: 'Team',
    description: '',
    interval: 'month',
    price: { priceInCents: 36900, currency: 'usd' },
    includedMinutes: { plan: 9000, trial: 180 },
    status: 'active',
    billing: { cycle: 'month', period: { start: '2026-10-28T00:00:00Z', end: '2026-11-28T00:00:00Z' }, lastInvoicePaidAt: null },
    cancelledAt: null,
    cancellation: { pending: false, accessEndsAt: null },
    pause: { state: 'none', startsAt: null, resumesAt: null, priceOnReturn: null },
    discount: { active: false, percentOff: null, discountedPrice: null, standardPrice: null, endsAt: null, fullPriceFrom: null },
    annualSwitch: { eligible: true, reason: null, annualPriceInCents: 398520, yearlySavingsInCents: 44280 },
    isPartnerFunded: false,
    partnerName: null,
    ...fields,
});

const ANNUAL = {
    interval: 'year',
    price: { priceInCents: 398520, currency: 'usd' },
    billing: { cycle: 'year', period: { start: '2026-11-18T00:00:00Z', end: '2027-11-18T00:00:00Z' }, lastInvoicePaidAt: null },
    annualSwitch: { eligible: false, reason: 'already_annual' as const, annualPriceInCents: null, yearlySavingsInCents: null },
};

test('eligible: the CTA shows the yearly saving in dollars and opens the switch', () => {
    const onSwitchToAnnual = vi.fn();
    render(<PlanCard subscription={subscription()} onSwitchToAnnual={onSwitchToAnnual} />);
    fireEvent.click(screen.getByRole('button', { name: 'Switch to annual · Save $442.80/yr' }));
    expect(onSwitchToAnnual).toHaveBeenCalledOnce();
    expect(screen.getByText('$369 / month')).toBeTruthy();
    expect(screen.getByText('Monthly · 150 hours / month')).toBeTruthy();
    expect(screen.getByText('Monthly plan renews Nov 28, 2026.')).toBeTruthy();
});

test('not eligible, no saving, or an older server without annualSwitch: no CTA', () => {
    const cases: Partial<ActiveSubscription>[] = [
        { annualSwitch: { eligible: false, reason: 'trialing', annualPriceInCents: 398520, yearlySavingsInCents: 44280 } },
        { annualSwitch: { eligible: true, reason: null, annualPriceInCents: 398520, yearlySavingsInCents: null } },
        { annualSwitch: undefined },
    ];
    for (const fields of cases) {
        render(<PlanCard subscription={subscription(fields)} onSwitchToAnnual={vi.fn()} />);
        expect(screen.queryByRole('button', { name: /switch to annual/i })).toBeNull();
        cleanup();
    }
});

test('annual plan: yearly price, Annual label and renewal, no CTA', () => {
    render(<PlanCard subscription={subscription(ANNUAL)} onSwitchToAnnual={vi.fn()} />);
    expect(screen.getByText('$3,985.20 / year')).toBeTruthy();
    expect(screen.getByText('Annual · 150 hours / month')).toBeTruthy();
    expect(screen.getByText('Annual plan renews Nov 18, 2027.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /switch to annual/i })).toBeNull();
});

test('partner-funded: partner footnote, no price', () => {
    render(
        <PlanCard
            subscription={subscription({ isPartnerFunded: true, partnerName: 'Acme', annualSwitch: undefined })}
            onSwitchToAnnual={vi.fn()}
        />,
    );
    expect(screen.getByText('Your subscription is paid by Acme.')).toBeTruthy();
    expect(screen.queryByText('$369 / month')).toBeNull();
});

test('trial with no billing cycle: no price and never labelled Yearly', () => {
    render(
        <PlanCard
            subscription={subscription({
                status: 'trialing',
                interval: null,
                billing: { cycle: null, period: { start: null, end: '2026-11-28T00:00:00Z' }, lastInvoicePaidAt: null },
                annualSwitch: undefined,
            })}
            onSwitchToAnnual={vi.fn()}
        />,
    );
    expect(screen.queryByText(/yearly|annual/i)).toBeNull();
    expect(screen.queryByText('$369 / month')).toBeNull();
    expect(screen.getByText('Your subscription renews on Nov 28, 2026.')).toBeTruthy();
});

test('canceled: keeps the access-until footnote', () => {
    render(<PlanCard subscription={subscription({ status: 'canceled', annualSwitch: undefined })} onSwitchToAnnual={vi.fn()} />);
    expect(screen.getByText('You can continue using Sayso until Nov 28, 2026.')).toBeTruthy();
});
