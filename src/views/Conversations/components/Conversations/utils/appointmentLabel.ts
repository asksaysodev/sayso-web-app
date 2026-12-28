import dayjs from 'dayjs';
import type { ConversationAppointment } from '@/types/coach';

/**
 * The appointment chip under the Smart Capture balls (prototype "option B",
 * https://claude.ai/artifact/1ZT5PEENpTntnREG6CfmKk). Dates are the call's local date and time.
 *   status   upcoming = after today, today = any time today, past = before today
 *   primary  the next date today or later; if every date is past, the most recent one
 *   more     how many other dates the call has (+N)
 */
export type AppointmentStatus = 'upcoming' | 'today' | 'past';

export interface AppointmentChipItem {
    id: string;
    status: AppointmentStatus;
    /** "Today", "Tomorrow" or "Thu, Dec 3" */
    day: string;
    /** "3:00 pm" or "Time TBD" */
    time: string;
    /** "Showing", "Meeting", ... */
    reason: string;
}

export interface AppointmentChip {
    primary: AppointmentChipItem;
    more: number;
    /** every dated appointment, earliest first */
    items: AppointmentChipItem[];
}

const REASONS: Record<string, string> = {
    listing_appointment: 'Listing appt',
    showing: 'Showing',
    meeting: 'Meeting',
    call: 'Call',
    send_and_follow_up: 'Follow-up',
    other: 'Appointment',
};

export const appointmentReason = (type: string) => REASONS[type] ?? 'Appointment';

/** SAYSO-715: the reason after "Appointment booked ·". "other" (or an unknown type) has none. */
const BOOKED_REASONS: Record<string, string> = {
    listing_appointment: 'Listing appointment',
    showing: 'Showing',
    meeting: 'Meeting',
    call: 'Call',
    send_and_follow_up: 'Follow-up',
};

/**
 * SAYSO-715 (no dates until the market time zone ships, SAYSO-770): why the appointment was booked.
 * The server counts as booked only an item with a day, so the reason comes from the first item
 * with a localDate, not the first in the list. null = show "Appointment booked" alone.
 */
export function bookedReason(appointments: ConversationAppointment[] | null | undefined): string | null {
    const booked = (appointments ?? []).find(a => a.localDate);
    return booked ? BOOKED_REASONS[booked.type] ?? null : null;
}

function toItem(a: ConversationAppointment, today: dayjs.Dayjs): AppointmentChipItem {
    const date = dayjs(a.localDate);
    const diff = date.startOf('day').diff(today.startOf('day'), 'day');
    const status: AppointmentStatus = diff < 0 ? 'past' : diff === 0 ? 'today' : 'upcoming';
    const day = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : date.format('ddd, MMM D');
    const time = a.localTime ? dayjs(`${a.localDate}T${a.localTime}`).format('h:mm a') : 'Time TBD';
    return { id: a.id, status, day, time, reason: appointmentReason(a.type) };
}

/** null = no dated appointment: show nothing (the caller may still show a plain "Appt booked"). */
export function appointmentChip(appointments: ConversationAppointment[] | null | undefined, today = dayjs()): AppointmentChip | null {
    const dated = (appointments ?? [])
        .filter(a => a.localDate)
        .sort((x, y) => `${x.localDate}${x.localTime ?? '99'}`.localeCompare(`${y.localDate}${y.localTime ?? '99'}`));
    if (dated.length === 0) return null;

    const items = dated.map(a => toItem(a, today));
    const primary = items.find(i => i.status !== 'past') ?? items[items.length - 1];
    return { primary, more: items.length - 1, items };
}
