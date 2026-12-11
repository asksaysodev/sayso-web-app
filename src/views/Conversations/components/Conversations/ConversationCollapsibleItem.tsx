import { useState } from 'react';
import dayjs from 'dayjs';
import { Collapsible } from '@animate-ui/react/primitives/base-ui/collapsible';
import type { FocusRequest } from './components/LpmamaCard';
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
import displayName from '@/utils/displayName';

/** Animate UI's disclosure animation runs 0.35s; the Appointment card waits that long to scroll. */
const EXPAND_MS = 350;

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
    // Right after the call: summary, chips and balls load as one skeleton and appear together, even
    // if the summary lands before the review.
    const isProcessing = isReviewing || isPendingSummary;
    const canAssignLead = isOwn && isConnected;
    const hasLeadChip = canAssignLead || (!isOwn && !!conversation.crm_lead_name);
    const hasPeople = hasLeadChip || !!ownerName;
    const nextSteps = conversation.next_steps ?? [];
    const hasNextSteps = !isProcessing && nextSteps.length > 0;
    // The review may still change the appointment, so nothing shows until it's done.
    const hasAppointment = !isProcessing && !!conversation.appointment_booked;

    // The chip opens the conversation straight on its Next Steps tab.
    const openNextSteps = () => {
        setActiveTab('Next Steps');
        if (!isOpen) onToggle();
    };

    // The appointment chip and the Smart Capture balls open Smart Capture with that topic's card in
    // focus (an open row just switches tab). A new object on every click, so clicking again focuses
    // the card again. A closed row first has to expand: the card waits for that, so it doesn't
    // scroll toward a moving target.
    const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
    const openSmartCapture = (topic: string) => {
        setActiveTab('Smart Capture');
        setFocusRequest({ topic, delayMs: isOpen ? 0 : EXPAND_MS });
        if (!isOpen) onToggle();
    };

    // A focus request is used once. Smart Capture remounts on a tab switch or a reopen, and a kept
    // request would scroll to and flash its card again; clicks by the user clear it.
    const toggle = () => {
        setFocusRequest(null);
        onToggle();
    };
    const changeTab = (tab: ConversationTab) => {
        setFocusRequest(null);
        setActiveTab(tab);
    };

    return (
        <Collapsible.Root open={isOpen} className={`conv-item${isOpen ? ' conv-item-open' : ''}`}>
            <div
                className="conv-head"
                role="button"
                tabIndex={0}
                onClick={toggle}
                onKeyDown={e => (e.key === 'Enter' || e.key === ' ') ? toggle() : undefined}
            >
                {/* Two rows on a grid: date · summary · Smart Capture on the first, time · chips ·
                    appointment on the second, each row sharing one baseline. */}
                <div className="conv-when">
                    <span className="conv-date">{date}</span>
                    <span className="conv-time">{time}</span>
                </div>

                <div className="conv-summary-cell">
                    {isProcessing
                        ? <div className="conv-summary conv-summary--skeleton" aria-busy="true" aria-label="Creating summary"><span className="conv-skel conv-skel--summary" /></div>
                        : <div className="conv-summary">{conversation.summary ?? 'No summary available.'}</div>}
                </div>

                <div className="conv-meta">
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

                    {ownerName && (
                        <span className="conv-agent">
                            <Avatar name={ownerName} />
                            {isOwn ? `${ownerName} (you)` : ownerName}
                        </span>
                    )}

                    {/* Three groups, a divider between any two that show: people | next steps | appointment */}
                    {/* Next steps and the appointment come from the review: one placeholder chip until then */}
                    {isProcessing && hasPeople && <span className="conv-meta-sep conv-meta-sep--group" aria-hidden />}
                    {isProcessing && <span className="conv-skel conv-skel--chip" aria-hidden />}

                    {hasNextSteps && hasPeople && <span className="conv-meta-sep conv-meta-sep--group" aria-hidden />}
                    {hasNextSteps && <NextStepsChip count={nextSteps.length} onOpen={openNextSteps} />}

                    {hasAppointment && (hasPeople || hasNextSteps) && (
                        <span className="conv-meta-sep conv-meta-sep--group" aria-hidden />
                    )}
                    {hasAppointment && (
                        <AppointmentChip appointments={conversation.appointments} appointmentBooked={conversation.appointment_booked} onOpen={() => openSmartCapture('appointment')} />
                    )}
                </div>

                {/* Smart Capture balls: their own column, centered on the two rows */}
                <div className="conv-side">
                    <ConversationSignalsPill
                        smartCaptures={conversation.smart_captures ?? []}
                        reviewing={isProcessing}
                        onOpen={openSmartCapture}
                    />
                </div>

                <span className="conv-toggle">
                    <PiCaretDown size={16} />
                </span>
            </div>

            {/* Animate UI collapsible: the panel grows from 0 to its height and fades in, and on close
                stays mounted until it has shrunk away. It follows the OS reduce-motion setting. */}
            <Collapsible.Panel className="conv-body">
                <ConversationTabs value={activeTab} onChange={changeTab} />
                <div className="conv-tabbody">
                    {activeTab === 'Cue' && <CueTab insights={conversation.insights ?? []} canRate={isOwn} />}
                    {activeTab === 'Smart Capture' && <SmartCaptureTab conversation={conversation} canEdit={isOwn} focusRequest={focusRequest} />}
                    {activeTab === 'Pulse' && <PulseTab pulse={pulse} />}
                    {activeTab === 'Next Steps' && <NextStepsTab nextSteps={nextSteps} isOwn={isOwn} reviewing={isReviewing} />}
                </div>
            </Collapsible.Panel>
        </Collapsible.Root>
    );
}
