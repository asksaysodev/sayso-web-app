import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import NextStepsChip from './NextStepsChip'

// SAYSO-678: the row's next steps chip. No chip for 0, no counter for 1, and a click opens the
// conversation without also toggling the row (the row head is clickable too).

afterEach(cleanup)

test('0 next steps: no chip', () => {
  render(<NextStepsChip count={0} onOpen={vi.fn()} />)
  expect(screen.queryByRole('button', { name: /next steps/i })).toBeNull()
})

test('1 next step: chip without a counter', () => {
  render(<NextStepsChip count={1} onOpen={vi.fn()} />)
  expect(screen.getByRole('button').textContent).toBe('Next steps')
  expect(document.querySelector('.conv-next-steps-count')).toBeNull()
})

test('3 next steps: chip with the counter', () => {
  render(<NextStepsChip count={3} onOpen={vi.fn()} />)
  expect(document.querySelector('.conv-next-steps-count')?.textContent).toBe('3')
})

test('click opens the next steps and does not reach the row', () => {
  const onOpen = vi.fn()
  const onRowClick = vi.fn()
  render(<div onClick={onRowClick}><NextStepsChip count={2} onOpen={onOpen} /></div>)
  fireEvent.click(screen.getByRole('button', { name: /next steps/i }))
  expect(onOpen).toHaveBeenCalledTimes(1)
  expect(onRowClick).not.toHaveBeenCalled()
})
