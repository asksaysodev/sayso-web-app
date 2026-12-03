import dayjs from 'dayjs';
import type { ConversationAppointment } from '@/types/coach';

/**
 * Dev-only preview of the appointment chip: open Conversations with ?apptMock and every row
 * without a real list gets one of five sample cases (upcoming, today +2, past +1, day only, none).
 * Never active in a production build.
 */
export function mockAppointments(conversationId: string): ConversationAppointment[] | null {
    if (!import.meta.env.DEV || !new URLSearchParams(window.location.search).has('apptMock')) return null;

    const day = (offset: number) => dayjs().add(offset, 'day').format('YYYY-MM-DD');
    const a = (id: string, localDate: string, localTime: string | null, type: string): ConversationAppointment => ({
        id, type, description: null, localDate, localTime, timeZone: null, startsAtUtc: null,
        precision: localTime ? 'exact' : 'day_only', tentative: false, calendarReady: !!localTime,
    });
    const cases: ConversationAppointment[][] = [
        [a('m1', day(2), '15:00', 'showing')],
        [a('m2', day(9), null, 'meeting'), a('m3', day(0), '14:00', 'listing_appointment'), a('m4', day(3), '10:30', 'showing')],
        [a('m5', day(-12), '11:00', 'meeting'), a('m6', day(-8), '09:00', 'other')],
        [a('m7', day(1), null, 'call')],
        [],
    ];
    const hash = [...conversationId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);
    return cases[hash % cases.length];
}
