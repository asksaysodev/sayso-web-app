import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { ConversationNextStep } from '@/types/coach'
import NextStepsTab from './NextStepsTab'

// SAYSO-678: two cards, the agent's first ("You" on your own conversation, else "Agent"), then
// the lead's; each list keeps the call's order.

afterEach(cleanup)

const step = (id: string, owner: 'agent' | 'lead', task: string): ConversationNextStep => ({
  id, owner, task, kind: 'send_info', due: null, localDate: null,
})

const steps = [
  step('1', 'lead', 'Check with partner about availability'),
  step('2', 'agent', 'Prepare an offer for the Atlanta property'),
  step('3', 'lead', 'Send the pre-approval letter'),
  step('4', 'agent', 'Bring the property paperwork'),
]

const items = (card: string) =>
  within(screen.getByRole('region', { name: card })).queryAllByRole('listitem').map(li => li.textContent)

test('own conversation: "You" card first, then "Lead", each in call order', () => {
  render(<NextStepsTab nextSteps={steps} isOwn />)
  expect(screen.getAllByRole('heading').map(h => h.textContent)).toEqual(['You', 'Lead'])
  expect(items('You')).toEqual(['Prepare an offer for the Atlanta property', 'Bring the property paperwork'])
  expect(items('Lead')).toEqual(['Check with partner about availability', 'Send the pre-approval letter'])
})

test('a teammate\'s conversation: the agent\'s card is "Agent"', () => {
  render(<NextStepsTab nextSteps={steps} isOwn={false} />)
  expect(screen.getAllByRole('heading')[0].textContent).toBe('Agent')
})

test('a side with no steps keeps its card, with a quiet empty line', () => {
  render(<NextStepsTab nextSteps={[step('1', 'agent', 'Send the list')]} isOwn />)
  expect(items('Lead')).toEqual([])
  expect(within(screen.getByRole('region', { name: 'Lead' })).getByText('Nothing for now')).toBeTruthy()
})
