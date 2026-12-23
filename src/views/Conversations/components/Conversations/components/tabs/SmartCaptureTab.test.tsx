import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { ConversationItem } from '@/types/coach'
import SmartCaptureTab from './SmartCaptureTab'

// SAYSO-718: the post-call review may still change the notes, so while it runs the tab shows a
// skeleton instead of notes an agent could edit (the server answers 409 to edits meanwhile).

vi.mock('../../hooks/useUpdateSmartCaptures', () => ({ default: () => ({ updateSmartCaptures: vi.fn() }) }))
// The CRM modal's imports reach the Supabase client, which throws without VITE_SUPABASE_URL (CI has no .env)
vi.mock('@/config/supabase', () => ({ supabase: {} }))

afterEach(cleanup)

const conversation = (fields: Partial<ConversationItem>): ConversationItem => ({
  id: 's1', created_at: '2027-01-01T00:00:00Z', ended_at: '2027-01-01T00:10:00Z', duration_in_minutes: 10,
  lead_type: 'buyer', crm_lead_name: null, crm_lead_id: null, crm_provider: null,
  summary: 'Sum', appointment_booked: false, insights: [], pulse: [],
  smart_captures: [{ id: 'c1', session_id: 's1', topic: 'price', content: '$450k max', created_at: 'x' }],
  ...fields,
} as ConversationItem)

test('reviewing: skeleton only, no notes, nothing editable', () => {
  render(<SmartCaptureTab conversation={conversation({ smart_capture_status: 'reviewing', smart_captures: [] })} canEdit />)
  expect(screen.getByLabelText('Loading Smart Capture')).toBeTruthy()
  expect(screen.queryByRole('button', { name: /edit/i })).toBeNull()
  expect(document.querySelectorAll('.conv-sc-card--skeleton').length).toBeGreaterThan(0)
})

test('ready (or an older server without the field): the notes show', () => {
  for (const smart_capture_status of ['ready', undefined] as const) {
    render(<SmartCaptureTab conversation={conversation({ smart_capture_status })} canEdit />)
    expect(screen.getByText('$450k max')).toBeTruthy()
    expect(screen.queryByLabelText('Loading Smart Capture')).toBeNull()
    cleanup()
  }
})
