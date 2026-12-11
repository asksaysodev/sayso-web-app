import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import useMFAStatus from '@/hooks/useMFAStatus'
import useHasSubscription from '@/hooks/useHasSubscription'
import SignupGuestGuard from './SignupGuestGuard'

vi.mock('@/context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/hooks/useMFAStatus', () => ({ default: vi.fn() }))
vi.mock('@/hooks/useHasSubscription', () => ({ default: vi.fn() }))
vi.mock('../SaysoLoader', () => ({ default: () => <p>loader</p> }))

const Shown = () => <p data-testid="location">{useLocation().pathname}</p>

const renderSignup = (signedIn: boolean, hasSubscription: boolean, url = '/signup?signup=true') => {
  vi.mocked(useMFAStatus).mockReturnValue('clear')
  vi.mocked(useHasSubscription).mockReturnValue(hasSubscription)
  vi.mocked(useAuth).mockReturnValue({
    user: signedIn ? { id: '1' } : null, loading: false, userLoading: false, accountNotFound: false,
  } as unknown as ReturnType<typeof useAuth>)
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/signup" element={<SignupGuestGuard><input aria-label="email" /></SignupGuestGuard>} />
        <Route path="*" element={<Shown />} />
      </Routes>
    </MemoryRouter>
  )
}

afterEach(cleanup)

test('signed out: shows the sign-up form', () => {
  renderSignup(false, false)
  screen.getByLabelText('email')
})

test('signed in with a subscription: goes to the dashboard', () => {
  renderSignup(true, true)
  expect(screen.getByTestId('location').textContent).toBe('/')
})

test('signed in without a subscription: goes to the plan page', () => {
  renderSignup(true, false)
  expect(screen.getByTestId('location').textContent).toBe('/signup/plan')
})

test('invited sign-up: goes to the dashboard', () => {
  renderSignup(true, false, '/signup?invite=abc')
  expect(screen.getByTestId('location').textContent).toBe('/')
})
