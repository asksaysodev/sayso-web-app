import dayjs from 'dayjs';
import type { ConversationAppointment } from '@/types/coach';

/**
 * The line under the Smart Capture pill: the first agreed appointment with a day, in the call's
 * local time ("Mon, Jan 18 · 3:00 PM"), plus "+N" when there are more. With no dated list but
 * appointment_booked set (older or legacy sessions), just "Appt booked". null = show nothing.
 */
export function appointmentLabel(appointments: ConversationAppointment[] | null | undefined, appointmentBooked: boolean | null): string | null {
    const dated = (appointments ?? []).filter(a => a.localDate);
    if (dated.length === 0) return appointmentBooked ? 'Appt booked' : null;

    const [first] = dated;
    const day = dayjs(first.localDate).format('ddd, MMM D');
    const time = first.localTime ? dayjs(`${first.localDate}T${first.localTime}`).format('h:mm A') : null;
    const more = dated.length > 1 ? ` +${dated.length - 1}` : '';
    return `${[day, time].filter(Boolean).join(' · ')}${first.tentative ? '?' : ''}${more}`;
}
