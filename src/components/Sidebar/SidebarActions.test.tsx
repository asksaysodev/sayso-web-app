import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { RequestedPathContext } from '@/context/RequestedPathContext'
import { useAuth } from '@/context/AuthContext'
import SidebarActions from './SidebarActions'

vi.mock('@/context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/hooks/useHasSubscription', () => ({ default: () => true }))

const DISMISSED_KEY = 'sayso-download-spotlight-dismissed'

/** The router stays on the dashboard, as it does under the desktop settings modal; only the real URL changes. */
const tree = (requestedPath: string) => (
  <MemoryRouter initialEntries={['/']}>
    <RequestedPathContext value={requestedPath}>
      <SidebarActions collapsed={false} spotlightDownload />
    </RequestedPathContext>
  </MemoryRouter>
)

const prompt = () => screen.queryByText('Download the app')
const backdrop = () => document.querySelector('.sidebar__spotlight-backdrop')

beforeEach(() => {
  sessionStorage.clear()
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  vi.mocked(useAuth).mockReturnValue({
    globalUser: { id: '1', email: 'a@b.c', account_type: 'individual' },
    updateGlobalUser: vi.fn(),
  } as unknown as ReturnType<typeof useAuth>)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the download prompt hides under the settings modal and returns once it closes', () => {
  const { rerender } = render(tree('/'))
  expect(prompt()).not.toBeNull()
  expect(backdrop()).not.toBeNull()

  rerender(tree('/settings?tab=connections'))
  expect(prompt()).toBeNull()
  expect(backdrop()).toBeNull()
  expect(document.querySelector('.sidebar__action--spotlight')).toBeNull()

  rerender(tree('/'))
  expect(prompt()).not.toBeNull()
  expect(sessionStorage.getItem(DISMISSED_KEY)).toBeNull()
})

test('the download prompt shows on the dashboard with a query string', () => {
  render(tree('/?foo=bar'))
  expect(prompt()).not.toBeNull()
})

test('dismissing the download prompt hides it for the session', () => {
  render(tree('/'))
  fireEvent.click(screen.getByLabelText('Dismiss'))
  expect(prompt()).toBeNull()
  expect(sessionStorage.getItem(DISMISSED_KEY)).toBe('1')
})
