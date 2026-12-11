import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ConversationAppointment } from '@/types/coach'
import AppointmentChip from './AppointmentChip'

// SAYSO-715: "Appointment booked · <reason>", no dates. A click opens the conversation on Smart
// Capture without also toggling the row (the row head is clickable too).

afterEach(cleanup)

const showing: ConversationAppointment = {
  id: 'a', type: 'showing', description: null, localDate: '2026-12-03', localTime: '15:00', timeZone: null,
  startsAtUtc: null, precision: 'exact', tentative: false, calendarReady: false,
}

test('not booked: no chip', () => {
  render(<AppointmentChip appointments={[showing]} appointmentBooked={false} onOpen={vi.fn()} />)
  expect(screen.queryByRole('button')).toBeNull()
})

test('booked: the reason and no date or time', () => {
  render(<AppointmentChip appointments={[showing]} appointmentBooked onOpen={vi.fn()} />)
  expect(screen.getByRole('button').textContent).toBe('Appointment booked·Showing')
})

test('booked without a list: "Appointment booked" alone', () => {
  render(<AppointmentChip appointments={null} appointmentBooked onOpen={vi.fn()} />)
  expect(screen.getByRole('button').textContent).toBe('Appointment booked')
})

test('click opens the appointment and does not reach the row', () => {
  const onOpen = vi.fn()
  const onRowClick = vi.fn()
  render(<div onClick={onRowClick}><AppointmentChip appointments={[showing]} appointmentBooked onOpen={onOpen} /></div>)
  fireEvent.click(screen.getByRole('button', { name: /appointment booked/i }))
  expect(onOpen).toHaveBeenCalledOnce()
  expect(onRowClick).not.toHaveBeenCalled()
})
