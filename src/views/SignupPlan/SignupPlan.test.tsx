import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import apiClient from '@/config/axios'
import { useAuth } from '@/context/AuthContext'
import useHasSubscription from '@/hooks/useHasSubscription'
import type { PricingPlan } from '@/views/Subscription/types'
import { useOptimisticSignupStore } from '@/store/optimisticSignupStore'
import SignupPlan from './index'

const checkout = vi.hoisted(() => vi.fn())

vi.mock('@/config/axios', () => ({ default: { get: vi.fn() } }))
vi.mock('@/context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/hooks/useHasSubscription', () => ({ default: vi.fn() }))
vi.mock('@/hooks/useSignOut', () => ({ default: () => ({ signOut: vi.fn(), isSigningOut: false }) }))
vi.mock('@/services/referralRocket', () => ({ hasReferralCookie: () => false }))
vi.mock('@/views/Subscription/hooks/useStripeCheckout', () => ({
  default: () => ({ mutateGetStripeCheckoutPageUrl: checkout, isPendingGetStripeCheckoutPageUrl: false }),
}))
vi.mock('@/components/layouts/AuthLayout', () => ({
  default: ({ title, subtitle, children }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode }) => (
    <><h1>{title}</h1>{subtitle}{children}</>
  ),
}))

const INDIVIDUAL = '/signup/plan?type=individual'
const TEAM = '/signup/plan?type=team'

const FEATURES:Record<string, string[]> = {
  Core: ['cue', 'playbooks'],
  Pro: ['cue', 'playbooks', 'pulse', 'smart_capture'],
  Elite: ['cue', 'map', 'playbooks', 'pulse', 'smart_capture'],
}

const tier = (accountType: 'individual' | 'team', name: string, hours: number, month: number, year: number, discount = 0) => ({
  id: `${accountType}-${name}`, name, description: `For ${accountType} ${name}`, features: null, accountType,
  generation: 'tiers', purchasable: true, popular: name === 'Pro', hasTrial: false, hasPackages: false, includedMinutes: hours * 60,
  includedFeatures: FEATURES[name].map((key) => ({ key, monthlyLimit: key === 'map' ? 150 : null })),
  pricingOptions: [['month', month], ['year', year]].map(([interval, dollars]) => ({
    stripePriceId: `${accountType}_${name}_${interval}`, interval, priceInCents: Number(dollars) * 100,
    discountInCents: discount * 100, currency: 'usd', includedMinutesPerMonth: hours * 60,
  })),
})

const tiers = (discount = 0) => [
  tier('individual', 'Core', 5, 49, 468, discount), tier('individual', 'Pro', 10, 69, 660, discount), tier('individual', 'Elite', 20, 99, 948, discount),
  tier('team', 'Core', 25, 249, 2388, discount), tier('team', 'Pro', 50, 399, 3828, discount), tier('team', 'Elite', 100, 579, 5556, discount),
] as unknown as PricingPlan[]

const Search = () => <p data-testid="search">{useLocation().search}</p>

const renderPage = async (plans: PricingPlan[], { referral = false, subscribed = false, accountReady = true, url = '/signup/plan', cached = false, accountType = 'individual' } = {}) => {
  vi.mocked(apiClient.get).mockResolvedValue({ data: plans })
  vi.mocked(useHasSubscription).mockReturnValue(subscribed)
  vi.mocked(useAuth).mockReturnValue({
    globalUser: accountReady ? { id: '1', account_type: accountType, has_referral_discount: referral } : null, attributionPending: false,
  } as unknown as ReturnType<typeof useAuth>)
  const queryClient = new QueryClient()
  if (cached) queryClient.setQueryData(['subscription-plans'], plans)
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}><SignupPlan /><Search /></MemoryRouter>
    </QueryClientProvider>,
  )
  await waitFor(() => screen.getAllByRole('article'))
}

const card = (name: string) => within(screen.getByRole('heading', { name }).closest('article') as HTMLElement)
const features = (name: string) => card(name).getAllByRole('listitem').map((item) => item.textContent)

beforeEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()
  useOptimisticSignupStore.getState().reset()
  // jsdom has no matchMedia; the toggles ask it for reduced motion.
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('opens on individual, yearly, with a link to the team plans and back', async () => {
  await renderPage(tiers())
  screen.getByRole('heading', { name: 'Select the plan for you' })
  card('Core').getByText('$39')
  card('Core').getByText('$468 billed yearly')

  fireEvent.click(screen.getByRole('button', { name: 'See team plans' }))
  screen.getByRole('heading', { name: 'Select the plan for your team' })
  card('Core').getByText('$2,388 billed yearly')

  fireEvent.click(screen.getByRole('button', { name: 'See individual plans' }))
  screen.getByRole('heading', { name: 'Select the plan for you' })
})

test('a team account without a subscription opens on the team plans', async () => {
  await renderPage(tiers(), { accountType: 'team' })
  screen.getByRole('heading', { name: 'Select the plan for your team' })
  cleanup()
  await renderPage(tiers(), { accountType: 'team', url: INDIVIDUAL })
  screen.getByRole('heading', { name: 'Select the plan for you' })
})

test('while the plans load, the heading and the three cards are already in place', async () => {
  const rendered = renderPage(tiers())
  screen.getByRole('heading', { name: 'Select the plan for you' })
  screen.getByRole('button', { name: 'See team plans' })
  expect(screen.getByRole('status', { name: 'Loading plans' }).querySelectorAll('.signupTierCard')).toHaveLength(3)
  expect(screen.queryAllByRole('article')).toHaveLength(0)
  await rendered
  screen.getByRole('heading', { name: 'Select the plan for you' })
})

test('plans animate in after the skeleton, and straight from sign-up even when already loaded', async () => {
  const isAnimated = () => !!screen.getAllByRole('article')[0].closest('.signupPlan--reveal')
  await renderPage(tiers())
  expect(isAnimated()).toBe(true)
  cleanup()
  await renderPage(tiers(), { cached: true })
  expect(isAnimated()).toBe(false)
  cleanup()
  useOptimisticSignupStore.setState({ status: 'pending' })
  await renderPage(tiers(), { cached: true, accountReady: false })
  expect(isAnimated()).toBe(true)
})

test('back from a canceled checkout, a team buyer still sees the team plans', async () => {
  await renderPage(tiers())
  fireEvent.click(screen.getByRole('button', { name: 'See team plans' }))
  cleanup()
  await renderPage(tiers(), { url: '/signup/plan?canceled=true' })
  screen.getByText('Payment canceled. You can pick a plan again.')
  screen.getByRole('heading', { name: 'Select the plan for your team' })
})

test('?type= picks the plans, over the remembered choice; anything else is ignored', async () => {
  sessionStorage.setItem('sayso-pricing-account-type', 'team')
  await renderPage(tiers(), { url: INDIVIDUAL })
  screen.getByRole('heading', { name: 'Select the plan for you' })
  cleanup()
  await renderPage(tiers(), { url: '/signup/plan?type=other' })
  screen.getByRole('heading', { name: 'Select the plan for your team' })
  cleanup()
  sessionStorage.clear()
  await renderPage(tiers(), { url: '/signup/plan?type=other' })
  screen.getByRole('heading', { name: 'Select the plan for you' })
})

test('individual, yearly: monthly equivalent, yearly total and features', async () => {
  await renderPage(tiers(), { url: INDIVIDUAL })
  expect(screen.getAllByRole('article')).toHaveLength(3)
  card('Core').getByText('$39')
  card('Core').getByText('$468 billed yearly')
  expect(features('Core')).toEqual(['5 conversation hours / month', 'Cue: live guidance', 'Playbook: your scripts on screen'])
  expect(features('Pro')).toEqual(['10 conversation hours / month', 'Everything in Core', 'Smart Capture: automatic call notes', 'Pulse: live market data'])
  expect(features('Elite')).toEqual(['20 conversation hours / month', 'Everything in Pro', 'Map: 150 searches / month'])
  card('Pro').getByText('Most popular')
  expect(screen.getAllByText('Most popular')).toHaveLength(1)
})

test('every button opens checkout with the price of the selected type, plan and interval', async () => {
  await renderPage(tiers())
  for (const accountType of ['individual', 'team']) {
    if (accountType === 'team') fireEvent.click(screen.getByRole('button', { name: 'See team plans' }))
    for (const [tab, interval] of [[/Monthly/, 'month'], [/Annually/, 'year']] as const) {
      fireEvent.click(screen.getByRole('tab', { name: tab }))
      for (const name of ['Core', 'Pro', 'Elite']) {
        fireEvent.click(screen.getByRole('button', { name: `Choose ${name}` }))
        expect(checkout).toHaveBeenLastCalledWith(`${accountType}_${name}_${interval}`)
      }
    }
  }
  expect(checkout).toHaveBeenCalledTimes(12)
})

test('team, monthly', async () => {
  await renderPage(tiers(), { url: TEAM })
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  card('Elite').getByText('$579')
  card('Elite').getByText('Billed monthly')
  expect(features('Elite')[0]).toBe('100 conversation hours / month')
})

test('a referral discount shows on the price and in the banner', async () => {
  await renderPage(tiers(20), { referral: true, url: INDIVIDUAL })
  screen.getByText('Special pricing available')
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  card('Core').getByText('$29')
  card('Core').getByLabelText('was $49')
  card('Core').getByText('First month $29, then $49/month')
  fireEvent.click(screen.getByRole('tab', { name: /Annually/ }))
  card('Core').getByText('First year $448, then $468/year')
})

test('switching drops the link\'s ?type=, so a reload keeps the new choice', async () => {
  await renderPage(tiers(), { url: `${INDIVIDUAL}&utm_source=x` })
  fireEvent.click(screen.getByRole('button', { name: 'See team plans' }))
  expect(screen.getByTestId('search').textContent).toBe('?utm_source=x')
  expect(sessionStorage.getItem('sayso-pricing-account-type')).toBe('team')
})

test('a plan picked before the account is ready can\'t be swapped off the screen', async () => {
  await renderPage(tiers(), { accountReady: false, url: TEAM })
  fireEvent.click(card('Pro').getByRole('button'))
  fireEvent.click(screen.getByRole('button', { name: 'See individual plans' }))
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly' }))
  screen.getByRole('heading', { name: 'Select the plan for your team' })
  card('Pro').getByText('$319')
  expect(checkout).not.toHaveBeenCalled()
})

test('an old offer link opens the normal page', async () => {
  await renderPage(tiers(), { url: '/signup/plan?offer=abc' })
  expect(apiClient.get).toHaveBeenCalledWith('/pricing/plans')
  expect(screen.queryByText('Special pricing available')).toBeNull()
})

test('with a subscription, no plan can be bought', async () => {
  await renderPage(tiers(), { subscribed: true })
  for (const button of screen.getAllByRole('button', { name: /^Choose/ })) expect(button).toHaveProperty('disabled', true)
})

test('until the new pricing is switched on, the page keeps the current plans', async () => {
  const current = { ...tier('individual', 'Core', 50, 179, 1499), id: 'old', name: 'Individual +', generation: 'new', includedFeatures: undefined }
  await renderPage([current] as unknown as PricingPlan[])
  screen.getByRole('heading', { name: 'Select your plan' })
  expect(screen.queryByRole('button', { name: /See (individual|team) plans/ })).toBeNull()
  screen.getByText("See what's included")
  screen.getByText('Save up to 30%')
  fireEvent.click(screen.getByRole('button', { name: 'Choose Individual +' }))
  expect(checkout).toHaveBeenCalledWith('individual_Core_year')
})
