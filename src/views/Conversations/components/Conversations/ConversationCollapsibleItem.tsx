import { useState } from 'react';
import dayjs from 'dayjs';
import { PiCaretDown } from 'react-icons/pi';
import AppointmentChip from './components/AppointmentChip';
import { Pencil, UserPlus } from 'lucide-react';
import { ConversationItem } from '@/types/coach';
import type { CrmLead } from '@/hooks/integrations/crm/types';
import ConversationSignalsPill from './components/ConversationSignalsPill';
import Avatar from './components/Avatar';
import ConversationTabs, { ConversationTab } from './components/ConversationTabs';
import CueTab from './components/tabs/CueTab';
import SmartCaptureTab from './components/tabs/SmartCaptureTab';
import PulseTab from './components/tabs/PulseTab';
import NextStepsTab from './components/tabs/NextStepsTab';
import NextStepsChip from './components/NextStepsChip';
import AddLeadDropdown from './components/AddLeadDropdown';
import useAttachConversationLead from './hooks/useAttachConversationLead';
import './styles/ConversationCollapsibleItem.css';
import useCrmConnection from '@/hooks/integrations/crm/useCrmConnection';
import ConversationPending from './ConversationPending';
import displayName from '@/utils/displayName';

interface Props {
    conversation: ConversationItem;
    isOpen: boolean;
    isOwn: boolean;
    onToggle: () => void;
}

export default function ConversationCollapsibleItem({ conversation, isOpen, isOwn, onToggle }: Props) {
    const [activeTab, setActiveTab] = useState<ConversationTab>('Smart Capture');
    const { attachLead } = useAttachConversationLead();
    const { isConnected } = useCrmConnection();

    const pulse = conversation.pulse ?? [];
    const time = dayjs(conversation.created_at).format('hh:mm a');
    const date = dayjs(conversation.created_at).isSame(dayjs(), 'day') ? 'Today' : dayjs(conversation.created_at).format('ddd, MMM DD');
	const isPendingSummary = conversation.summary === 'Creating conversation summary';
    const ownerName = conversation.owner ? displayName(conversation.owner) : null;
    const isReviewing = conversation.smart_capture_status === 'reviewing';
    const canAssignLead = isOwn && isConnected;
    const nextSteps = conversation.next_steps ?? [];

    // The chip opens the conversation straight on its Next Steps tab.
    const openNextSteps = () => {
        setActiveTab('Next Steps');
        if (!isOpen) onToggle();
    };

    return (
        <div className={`conv-item${isOpen ? ' conv-item-open' : ''}`}>
            <div
                className="conv-head"
                role="button"
                tabIndex={0}
                onClick={onToggle}
                onKeyDown={e => (e.key === 'Enter' || e.key === ' ') ? onToggle() : undefined}
            >
                {/* Two rows on a grid: date · summary · Smart Capture on the first, time · chips ·
                    appointment on the second, each row sharing one baseline. */}
                <span className="conv-date">{date}</span>
                <span className="conv-time">{time}</span>

                <div className="conv-summary-cell">
                    {isPendingSummary
                        ? <ConversationPending />
                        : <div className="conv-summary">{conversation.summary ?? 'No summary available.'}</div>}
                </div>

                <div className="conv-meta">
                    <span className="conv-time-inline">{time} · {date}</span>
                    <span className="conv-meta-sep conv-meta-sep--after-time" />

                    {!isOwn && conversation.crm_lead_name && (
                        <span className="conv-client">
                            <Avatar name={conversation.crm_lead_name} />
                            {conversation.crm_lead_name}
                        </span>
                    )}

                    {canAssignLead && <AddLeadDropdown
                        currentLeadName={conversation.crm_lead_name}
                        currentLeadId={conversation.crm_lead_id}
                        currentLeadProvider={conversation.crm_provider}
                        canAssignLead={canAssignLead}
                        trigger={conversation.crm_lead_name
                            ? (
                                <button className="conv-client-btn">
                                    <Avatar name={conversation.crm_lead_name} />
                                    {conversation.crm_lead_name}
                                    <Pencil size={12} className="conv-client-edit-icon" />
                                </button>
                            ) : (
                                <button className="conv-add-lead">
                                    <UserPlus size={12} />
                                    Add lead
                                </button>
                            )
                        }
                        onSelect={(lead: CrmLead | null) => {
                            attachLead({ conversationId: conversation.id, lead });
                        }}
                    />}

                    {ownerName && <span className="conv-agent">{ownerName}</span>}

                    <NextStepsChip count={nextSteps.length} onOpen={openNextSteps} />
                </div>

                <div className="conv-signals-cell">
                    <ConversationSignalsPill
                        smartCaptures={conversation.smart_captures ?? []}
                        reviewing={isReviewing}
                    />
                </div>

                <div className="conv-appt-cell">
                    {/* The review may still change the appointment, so nothing shows until it's done. */}
                    {!isReviewing && (
                        <AppointmentChip appointments={conversation.appointments} appointmentBooked={conversation.appointment_booked} />
                    )}
                </div>

                <span className="conv-toggle">
                    <PiCaretDown size={16} />
                </span>
            </div>

            {isOpen && (
                <div className="conv-body">
                    <ConversationTabs value={activeTab} onChange={setActiveTab} />
                    <div className="conv-tabbody">
                        {activeTab === 'Cue' && <CueTab insights={conversation.insights ?? []} canRate={isOwn} />}
                        {activeTab === 'Smart Capture' && <SmartCaptureTab conversation={conversation} canEdit={isOwn} />}
                        {activeTab === 'Pulse' && <PulseTab pulse={pulse} />}
                        {activeTab === 'Next Steps' && <NextStepsTab nextSteps={nextSteps} />}
                    </div>
                </div>
            )}
        </div>
    );
}
