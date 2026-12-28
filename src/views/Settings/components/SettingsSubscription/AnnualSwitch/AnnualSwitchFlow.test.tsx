import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, test, vi, type Mock } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import getAnnualSwitchPreview from '@/views/Subscription/services/getAnnualSwitchPreview';
import switchToAnnual from '@/views/Subscription/services/switchToAnnual';
import type { AnnualSwitchPreview, GetAccountSubscriptionResponse, SwitchToAnnualResponse } from '@/views/Subscription/types';
import SubscriptionSheet from '../SubscriptionSheet';
import type { ActiveSubscription } from '../utils';

vi.mock('@/views/Subscription/services/getAnnualSwitchPreview', () => ({ default: vi.fn() }));
vi.mock('@/views/Subscription/services/switchToAnnual', () => ({ default: vi.fn() }));
vi.mock('@/views/Subscription/services/getBillingPortalUrl', () => ({ default: vi.fn(() => new Promise(() => {})) }));
const refreshActivePlan = vi.fn();
vi.mock('@/views/Subscription/hooks/useRefreshActivePlan', () => ({ default: () => refreshActivePlan }));
const showToast = vi.fn();
vi.mock('@/context/ToastContext', () => ({ useToast: () => ({ showToast }) }));
vi.mock('@sentry/react', () => ({ captureException: vi.fn(), captureMessage: vi.fn(), addBreadcrumb: vi.fn() }));
vi.mock('@/config/supabase', () => ({ supabase: {} }));

const SUBSCRIPTION = {
    name: 'Team',
    interval: 'month',
    price: { priceInCents: 36900, currency: 'usd' },
    billing: { cycle: 'month', period: { start: null, end: null }, lastInvoicePaidAt: null },
} as ActiveSubscription;
const PLAN = { subscription: SUBSCRIPTION, invoices: [{ id: 'in_old' }] } as GetAccountSubscriptionResponse;

const PREVIEW: AnnualSwitchPreview = {
    annualPriceInCents: 398520,
    creditInCents: 11903,
    dueTodayInCents: 386617,
    newPeriodStart: '2026-11-18T00:00:00Z',
    newPeriodEnd: '2027-11-18T00:00:00Z',
    currency: 'usd',
    includedMinutes: 9000,
    paymentMethod: { brand: 'visa', last4: '4242' },
    discountEndsOnSwitch: false,
    prorationDate: 1795000000,
};

const RESULT: SwitchToAnnualResponse = {
    interval: 'year',
    priceInCents: 398520,
    currency: 'usd',
    includedMinutes: 9000,
    period: { start: '2026-11-18T00:00:00Z', end: '2027-11-18T00:00:00Z' },
    amountPaidInCents: 386617,
};

const apiError = (status: number, data: Record<string, unknown>) =>
    new AxiosError('Request failed', 'ERR_BAD_RESPONSE', undefined, undefined, {
        status, data, statusText: '', headers: {}, config: { headers: new AxiosHeaders() },
    } as AxiosResponse);

let onOpenChange: Mock<(open: boolean) => void>;

const renderSheet = () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(['active-plan'], PLAN);
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    render(<SubscriptionSheet flow='switchToAnnual' open onOpenChange={onOpenChange} subscription={SUBSCRIPTION} />, { wrapper });
};

const confirmButton = () => screen.findByRole('button', { name: 'Switch & pay $3,866.17' });

const returnToTab = () => act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
});

beforeEach(() => {
    // jsdom has no matchMedia; the drawer reads prefers-reduced-motion through it.
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    onOpenChange = vi.fn();
    vi.mocked(getAnnualSwitchPreview).mockResolvedValue(PREVIEW);
    refreshActivePlan.mockResolvedValue(true);
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    focusManager.setFocused(undefined);
    vi.resetAllMocks();
});

test('confirm shows every preview field, then the switch charges at the preview\'s prorationDate', async () => {
    vi.mocked(switchToAnnual).mockResolvedValue(RESULT);
    renderSheet();
    expect(screen.getByText('Loading your price')).toBeTruthy();

    fireEvent.click(await confirmButton());
    expect(screen.getByText('Team Monthly')).toBeTruthy();
    expect(screen.getByText('$3,985.20 / year')).toBeTruthy();
    expect(screen.getByText('−$119.03')).toBeTruthy();
    expect(screen.getByText(/renews on Nov 18, 2027/)).toBeTruthy();
    expect(screen.getByText('Your available hours reset to 150 today.')).toBeTruthy();
    expect(screen.getByText('Visa ending in 4242')).toBeTruthy();
    expect(screen.getByText('To switch back to monthly billing, contact support.')).toBeTruthy();
    expect(screen.queryByText(/refund/i)).toBeNull();

    expect(await screen.findByText('You’re on annual billing')).toBeTruthy();
    expect(vi.mocked(switchToAnnual).mock.calls[0][0]).toEqual({ prorationDate: PREVIEW.prorationDate });
    expect(screen.getByText('Paid today')).toBeTruthy();
});

test('the plan counts as switched only once billing history has the new invoice', async () => {
    vi.mocked(switchToAnnual).mockResolvedValue(RESULT);
    renderSheet();
    fireEvent.click(await confirmButton());
    await screen.findByText('You’re on annual billing');

    const isUpdated = refreshActivePlan.mock.calls[0][0];
    const annual = { ...SUBSCRIPTION, billing: { ...SUBSCRIPTION.billing, cycle: 'year' } };
    expect(isUpdated(annual, { subscription: annual, invoices: [{ id: 'in_old' }] })).toBe(false);
    expect(isUpdated(annual, { subscription: annual, invoices: [{ id: 'in_old' }, { id: 'in_new' }] })).toBe(true);
});

test('while paying, Close, Back and Escape are blocked', async () => {
    vi.mocked(switchToAnnual).mockReturnValue(new Promise(() => {}));
    renderSheet();
    fireEvent.click(await confirmButton());

    expect(await screen.findByText('Processing your payment')).toBeTruthy();
    expect(screen.getByText(/We’re charging \$3,866.17 to Visa ending in 4242/)).toBeTruthy();
    const close = screen.getByRole('button', { name: 'Close' }) as HTMLButtonElement;
    const back = screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement;
    expect(close.disabled).toBe(true);
    expect(back.disabled).toBe(true);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();
});

test('a declined card (402) shows Failed with Manage billing; nothing changed', async () => {
    vi.mocked(switchToAnnual).mockRejectedValue(apiError(402, { code: 'PAYMENT_FAILED', error: 'declined' }));
    renderSheet();
    fireEvent.click(await confirmButton());

    expect(await screen.findByText('Payment couldn’t be completed')).toBeTruthy();
    expect(screen.getByText(/still monthly and you weren’t charged/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Manage billing' })).toBeTruthy();
});

test('3DS (402 PAYMENT_ACTION_REQUIRED) shows Failed with the server\'s words', async () => {
    vi.mocked(switchToAnnual).mockRejectedValue(
        apiError(402, { code: 'PAYMENT_ACTION_REQUIRED', error: 'Your bank needs you to confirm this payment.' }),
    );
    renderSheet();
    fireEvent.click(await confirmButton());

    expect(await screen.findByText('Your bank needs you to confirm this payment.')).toBeTruthy();
    expect(screen.queryByText(/weren’t charged/)).toBeNull();
});

test('no longer eligible (409) closes the sheet, refreshes and says why', async () => {
    vi.mocked(switchToAnnual).mockRejectedValue(
        apiError(409, { code: 'not_eligible', reason: 'paused', error: 'Your subscription is paused.' }),
    );
    renderSheet();
    fireEvent.click(await confirmButton());

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(showToast).toHaveBeenCalledWith('error', 'Your subscription is paused.');
});

test('an unconfirmed attempt (502) stays on confirm; the retry that finds it applied shows Success', async () => {
    vi.mocked(switchToAnnual)
        .mockRejectedValueOnce(apiError(502, { code: 'stripe_error', error: 'x' }))
        .mockRejectedValueOnce(apiError(409, { code: 'not_eligible', reason: 'already_annual', error: 'x' }));
    renderSheet();
    fireEvent.click(await confirmButton());

    expect(await screen.findByText("We couldn't confirm whether this went through. Try again to check.")).toBeTruthy();
    expect(screen.queryByText(/weren’t charged/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('You’re on annual billing')).toBeTruthy();
    expect(vi.mocked(switchToAnnual).mock.calls[1][0]).toEqual({ prorationDate: PREVIEW.prorationDate });
    expect(onOpenChange).not.toHaveBeenCalled();
});

test('an expired preview (409 preview_expired) re-quotes and asks again, even after an unconfirmed attempt', async () => {
    const requoted = { ...PREVIEW, dueTodayInCents: 386517, prorationDate: PREVIEW.prorationDate + 3600 };
    vi.mocked(getAnnualSwitchPreview).mockResolvedValueOnce(PREVIEW).mockResolvedValueOnce(requoted);
    vi.mocked(switchToAnnual)
        .mockRejectedValueOnce(apiError(502, { code: 'stripe_error', error: 'x' }))
        .mockRejectedValueOnce(apiError(409, { code: 'preview_expired', error: 'Your price changed.' }))
        .mockResolvedValueOnce(RESULT);
    renderSheet();
    fireEvent.click(await confirmButton());
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    fireEvent.click(await screen.findByRole('button', { name: 'Switch & pay $3,865.17' }));
    expect(screen.getByText('Your price was updated. Review the new amount before you confirm.')).toBeTruthy();
    expect(await screen.findByText('You’re on annual billing')).toBeTruthy();
    expect(vi.mocked(switchToAnnual).mock.calls[2][0]).toEqual({ prorationDate: requoted.prorationDate });
});

test('a failed preview can be retried', async () => {
    vi.mocked(getAnnualSwitchPreview).mockRejectedValue(apiError(429, { error: 'Too many requests' }));
    renderSheet();

    const retry = await screen.findByRole('button', { name: 'Try again' });
    vi.mocked(getAnnualSwitchPreview).mockResolvedValue(PREVIEW);
    fireEvent.click(retry);
    expect(screen.getByText('We couldn’t load your price')).toBeTruthy();
    expect(await confirmButton()).toBeTruthy();
});

test('a preview refused as already annual closes the sheet with a success toast', async () => {
    vi.mocked(getAnnualSwitchPreview).mockRejectedValue(
        apiError(409, { code: 'not_eligible', reason: 'already_annual', error: 'Already annual.' }),
    );
    renderSheet();

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(showToast).toHaveBeenCalledWith('success', 'Already annual.');
});

test('no card on file with money due: confirm is disabled until a card is added', async () => {
    vi.mocked(getAnnualSwitchPreview).mockResolvedValue({ ...PREVIEW, paymentMethod: null });
    renderSheet();

    const confirm = (await confirmButton()) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(screen.getByText('Add a payment method in Manage billing before you switch.')).toBeTruthy();
});

test('Failed offers Try again, which re-quotes and returns to confirm', async () => {
    vi.mocked(switchToAnnual).mockRejectedValue(apiError(402, { code: 'PAYMENT_FAILED', error: 'declined' }));
    renderSheet();
    fireEvent.click(await confirmButton());
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await confirmButton()).toBeTruthy();
    expect(screen.queryByText('Payment couldn’t be completed')).toBeNull();
    expect(vi.mocked(getAnnualSwitchPreview)).toHaveBeenCalledTimes(2);
});

test('an expired preview whose re-quote fails shows the price error, not the old amounts', async () => {
    vi.mocked(getAnnualSwitchPreview).mockResolvedValueOnce(PREVIEW).mockRejectedValue(apiError(429, { error: 'Too many requests' }));
    vi.mocked(switchToAnnual).mockRejectedValue(apiError(409, { code: 'preview_expired', error: 'Your price changed.' }));
    renderSheet();
    fireEvent.click(await confirmButton());

    expect(await screen.findByText('We couldn’t load your price')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Switch & pay/ })).toBeNull();
});

test('promo, nothing due today and no card on file', async () => {
    vi.mocked(getAnnualSwitchPreview).mockResolvedValue({
        ...PREVIEW, discountEndsOnSwitch: true, dueTodayInCents: 0, paymentMethod: null,
    });
    renderSheet();

    const confirm = (await screen.findByRole('button', { name: 'Switch to annual' })) as HTMLButtonElement;
    expect(confirm.disabled).toBe(false);
    expect(screen.getByText(/current promotion ends when you switch/)).toBeTruthy();
    expect(screen.getByText('Add a payment method in Manage billing before you switch.')).toBeTruthy();
});

test('after an unconfirmed attempt, a 409 for another reason is not mistaken for success', async () => {
    vi.mocked(switchToAnnual)
        .mockRejectedValueOnce(apiError(502, { code: 'stripe_error', error: 'x' }))
        .mockRejectedValueOnce(apiError(409, { code: 'not_eligible', reason: 'paused', error: 'Your subscription is paused.' }));
    renderSheet();
    fireEvent.click(await confirmButton());
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(screen.queryByText('You’re on annual billing')).toBeNull();
    expect(showToast).toHaveBeenCalledWith('error', 'Your subscription is paused.');
});

test('a card changed in the billing portal shows on return, with a notice when the amount moved', async () => {
    const requoted = { ...PREVIEW, dueTodayInCents: 386517, paymentMethod: { brand: 'visa', last4: '1111' } };
    vi.mocked(getAnnualSwitchPreview).mockResolvedValueOnce(PREVIEW).mockResolvedValueOnce(requoted);
    renderSheet();
    await confirmButton();
    fireEvent.click(screen.getByRole('button', { name: 'Manage billing' }));
    returnToTab();

    expect(await screen.findByText('Visa ending in 1111')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Switch & pay $3,865.17' })).toBeTruthy();
    expect(screen.getByText('Your price was updated. Review the new amount before you confirm.')).toBeTruthy();
});

test('focus leaves the quote alone when the portal was not opened', async () => {
    renderSheet();
    await confirmButton();
    returnToTab();

    expect(vi.mocked(getAnnualSwitchPreview)).toHaveBeenCalledTimes(1);
});

test('focus while paying does not re-quote, even after opening the portal', async () => {
    vi.mocked(switchToAnnual).mockReturnValue(new Promise(() => {}));
    renderSheet();
    const confirm = await confirmButton();
    fireEvent.click(screen.getByRole('button', { name: 'Manage billing' }));
    fireEvent.click(confirm);
    await screen.findByText('Processing your payment');
    returnToTab();

    expect(vi.mocked(getAnnualSwitchPreview)).toHaveBeenCalledTimes(1);
});

test('a re-quote refused for no billing access (403) shows the server\'s words, not a retry', async () => {
    vi.mocked(getAnnualSwitchPreview)
        .mockResolvedValueOnce(PREVIEW)
        .mockRejectedValue(apiError(403, { error: 'Billing is managed by the account owner' }));
    vi.mocked(switchToAnnual).mockRejectedValue(apiError(409, { code: 'preview_expired', error: 'Your price changed.' }));
    renderSheet();
    fireEvent.click(await confirmButton());

    expect(await screen.findByText('Billing is managed by the account owner')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});
