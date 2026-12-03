import clsx from 'clsx';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import type { ConversationAppointment } from '@/types/coach';
import { appointmentChip, type AppointmentStatus } from '../utils/appointmentLabel';

const STATUS_LABEL: Record<AppointmentStatus, string> = { upcoming: 'Upcoming', today: 'Today', past: 'Past' };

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
}

/**
 * SAYSO-712: the appointment under the Smart Capture balls (prototype option B, read-only for now;
 * edit / remove / Undo come with part 2). Green when upcoming, solid green today, gray when past;
 * +N when the call has more dates, and hovering lists them all in order.
 */
export default function AppointmentChip({ appointments, appointmentBooked }: Props) {
    const chip = appointmentChip(appointments);

    // Older and legacy calls: a booked flag without a date.
    if (!chip) {
        return appointmentBooked
            ? <span className="conv-appt conv-appt--upcoming"><CalendarIcon />Appt booked</span>
            : null;
    }

    const { primary, more, items } = chip;
    const body = (
        <span
            className={clsx('conv-appt', `conv-appt--${primary.status}`)}
            onClick={e => e.stopPropagation()}
        >
            <CalendarIcon />
            <span>{primary.day} · {primary.time}</span>
            <span className="conv-appt-dot">·</span>
            <span className="conv-appt-reason">{primary.reason}</span>
            {more > 0 && <span className="conv-appt-more">+{more}</span>}
        </span>
    );

    if (more === 0) return body;

    return (
        <TooltipProvider delayDuration={100}>
            <Tooltip>
                <TooltipTrigger asChild>{body}</TooltipTrigger>
                <TooltipContent side="bottom" align="end" sideOffset={6} className="conv-appt-list">
                    <div className="conv-appt-list-head">{items.length} dates, in order</div>
                    <ul>
                        {items.map(item => (
                            <li
                                key={item.id}
                                className={clsx('conv-appt-item', `conv-appt-item--${item.status}`, item.id === primary.id && 'conv-appt-item--primary')}
                            >
                                <span className="conv-appt-item-dot" />
                                <span className="conv-appt-item-main">
                                    <b>{item.day} · {item.time}</b>
                                    <span>{item.reason}</span>
                                </span>
                                <span className="conv-appt-item-status">{STATUS_LABEL[item.status]}</span>
                            </li>
                        ))}
                    </ul>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}
