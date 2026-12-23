import type { ConversationAppointment } from '@/types/coach';
import { bookedReason } from '../utils/appointmentLabel';

// The prototype's calendar glyph (heavier stroke than the Phosphor one)
const CalendarIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
);

interface Props {
    appointments: ConversationAppointment[] | null | undefined;
    appointmentBooked: boolean | null;
    /** Opens the conversation on Smart Capture with the Appointment card in focus. */
    onOpen: () => void;
}

/**
 * SAYSO-715: "Appointment booked · Showing", green, when the call booked an appointment. No date,
 * time or time zone until each company sets its market time zone: the dated chip, the list and
 * add to calendar come back with SAYSO-770 (appointmentChip in ../utils/appointmentLabel).
 */
export default function AppointmentChip({ appointments, appointmentBooked, onOpen }: Props) {
    if (!appointmentBooked) return null;

    const reason = bookedReason(appointments);
    return (
        <button
            type="button"
            className="conv-appt conv-appt--upcoming conv-appt--button"
            onClick={e => {
                e.stopPropagation();
                onOpen();
            }}
            onKeyDown={e => e.stopPropagation()}
        >
            <CalendarIcon />
            <span>Appointment booked</span>
            {reason && (
                <>
                    <span className="conv-appt-dot">·</span>
                    <span className="conv-appt-reason">{reason}</span>
                </>
            )}
        </button>
    );
}
