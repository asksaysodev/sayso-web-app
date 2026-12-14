import { useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Modal, ModalHeader } from '@/components/ds/Modal'
import { Sheet, SheetHeader } from '.'

const onModalOpenChange = vi.fn()

beforeEach(() => {
  // jsdom has no matchMedia; the drawer reads prefers-reduced-motion through it.
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function SheetInModal() {
  const [open, setOpen] = useState(false)
  return (
    <Modal open onOpenChange={onModalOpenChange} aria-describedby={undefined}>
      <ModalHeader title="Account settings" />
      <button onClick={() => setOpen(true)}>I want to cancel</button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetHeader title="Team subscription" />
        <button>Continue</button>
      </Sheet>
    </Modal>
  )
}

const openSheet = async () => {
  render(<SheetInModal />)
  fireEvent.click(screen.getByText('I want to cancel'))
  return screen.findByText('Continue')
}

// A Radix modal sets pointer-events: none on the body and only its own content opts back in, so a
// sheet portaled to the body shows up but can't be clicked (the cancel flow in Account settings).
test('a sheet opened from a modal renders inside the modal', async () => {
  const button = await openSheet()

  expect(document.body.style.pointerEvents).toBe('none')
  expect(button.closest<HTMLElement>('.ds-modal')?.style.pointerEvents).toBe('auto')
})

test('Escape closes the sheet and leaves the modal open', async () => {
  await openSheet()

  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })

  await waitFor(() => expect(screen.queryByText('Continue')).toBeNull())
  expect(onModalOpenChange).not.toHaveBeenCalled()
})
