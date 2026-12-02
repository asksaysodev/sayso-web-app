import { expect, test } from 'vitest'
import type { ConversationAppointment } from '@/types/coach'
import { appointmentLabel } from './appointmentLabel'

const appt = (fields: Partial<ConversationAppointment>): ConversationAppointment => ({
  id: 'a', type: 'showing', description: null, localDate: '2027-01-18', localTime: '15:00', timeZone: null,
  startsAtUtc: null, precision: 'exact', tentative: false, calendarReady: false, ...fields,
})

test('day and time in the call\'s local time', () => {
  expect(appointmentLabel([appt({})], true)).toBe('Mon, Jan 18 · 3:00 PM')
})

test('day only, tentative, and more than one', () => {
  expect(appointmentLabel([appt({ localTime: null, precision: 'day' })], true)).toBe('Mon, Jan 18')
  expect(appointmentLabel([appt({ tentative: true })], true)).toBe('Mon, Jan 18 · 3:00 PM?')
  expect(appointmentLabel([appt({}), appt({ id: 'b', localDate: '2027-01-20' })], true)).toBe('Mon, Jan 18 · 3:00 PM +1')
})

test('no dated appointment: "Appt booked" only when the flag is set', () => {
  expect(appointmentLabel([appt({ localDate: null, localTime: null, precision: 'vague' })], true)).toBe('Appt booked')
  expect(appointmentLabel(null, true)).toBe('Appt booked')
  expect(appointmentLabel(undefined, false)).toBeNull()
  expect(appointmentLabel([], null)).toBeNull()
})
