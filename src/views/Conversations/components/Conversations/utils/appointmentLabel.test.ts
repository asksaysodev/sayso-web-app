import { expect, test } from 'vitest'
import dayjs from 'dayjs'
import type { ConversationAppointment } from '@/types/coach'
import { appointmentChip, bookedReason } from './appointmentLabel'

// Prototype rules (option B): status by day, the chip shows the next date today or later, else the
// most recent past one; +N counts the rest. "Today" in these tests = Tue, Dec 1 2026.
const TODAY = dayjs('2026-12-01T12:00:00')

const appt = (id: string, localDate: string | null, localTime: string | null, type = 'showing'): ConversationAppointment => ({
  id, type, description: null, localDate, localTime, timeZone: null, startsAtUtc: null,
  precision: localTime ? 'exact' : 'day_only', tentative: false, calendarReady: false,
})

test('one upcoming date: day, time and reason', () => {
  const chip = appointmentChip([appt('a', '2026-12-03', '15:00')], TODAY)!
  expect(chip.primary).toEqual({ id: 'a', status: 'upcoming', day: 'Thu, Dec 3', time: '3:00 pm', reason: 'Showing' })
  expect(chip.more).toBe(0)
})

test('Today and Tomorrow; no time = Time TBD', () => {
  expect(appointmentChip([appt('a', '2026-12-01', '09:00', 'meeting')], TODAY)!.primary).toMatchObject({ status: 'today', day: 'Today', time: '9:00 am', reason: 'Meeting' })
  expect(appointmentChip([appt('a', '2026-12-02', null, 'call')], TODAY)!.primary).toMatchObject({ status: 'upcoming', day: 'Tomorrow', time: 'Time TBD', reason: 'Call' })
})

test('several dates: the next one today or later is on the chip, +N counts the rest, list in order', () => {
  const chip = appointmentChip([appt('x', '2026-12-10', null), appt('y', '2026-12-01', '14:00'), appt('z', '2026-11-28', '10:30')], TODAY)!
  expect(chip.primary.id).toBe('y')
  expect(chip.more).toBe(2)
  expect(chip.items.map(i => [i.id, i.status])).toEqual([['z', 'past'], ['y', 'today'], ['x', 'upcoming']])
})

test('every date past: the most recent one', () => {
  const chip = appointmentChip([appt('a', '2026-11-20', '11:00'), appt('b', '2026-11-24', '09:00', 'other')], TODAY)!
  expect(chip.primary).toMatchObject({ id: 'b', status: 'past', day: 'Tue, Nov 24', reason: 'Appointment' })
  expect(chip.more).toBe(1)
})

test('no dated appointment: null', () => {
  expect(appointmentChip([appt('a', null, null)], TODAY)).toBeNull()
  expect(appointmentChip(null, TODAY)).toBeNull()
  expect(appointmentChip([], TODAY)).toBeNull()
})

// SAYSO-715: "Appointment booked · <reason>", no dates
test('booked reason: from the first item with a day, not the first item', () => {
  expect(bookedReason([appt('a', null, null, 'call'), appt('b', '2026-12-03', null, 'showing')])).toBe('Showing')
  expect(bookedReason([appt('a', '2026-12-03', '10:00', 'listing_appointment')])).toBe('Listing appointment')
  expect(bookedReason([appt('a', '2026-12-03', null, 'send_and_follow_up')])).toBe('Follow-up')
})

test('booked reason: none for "other", an undated list or no list', () => {
  expect(bookedReason([appt('a', '2026-12-03', null, 'other')])).toBeNull()
  expect(bookedReason([appt('a', null, null, 'showing')])).toBeNull()
  expect(bookedReason(null)).toBeNull()
  expect(bookedReason(undefined)).toBeNull()
})
