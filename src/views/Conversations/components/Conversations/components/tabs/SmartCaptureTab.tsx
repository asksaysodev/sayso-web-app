import { useState } from 'react';
import { ConversationItem } from '@/types/coach';
import { getProvider } from '@/hooks/integrations/crm/providers/registry';
import { LPMAMA_CONFIG, CAPTURE_DISPLAY_ORDER } from '../../constants/lpmama';
import useUpdateSmartCaptures from '../../hooks/useUpdateSmartCaptures';
import LpmamaCard, { type FocusRequest } from '../LpmamaCard';
import CrmResyncModal from '../CrmResyncModal';

interface Props {
    conversation: ConversationItem;
    canEdit: boolean;
    /** Scroll to this topic's card and highlight it (the row's appointment chip asks for 'appointment'). */
    focusRequest?: FocusRequest | null;
}

export default function SmartCaptureTab({ conversation, canEdit, focusRequest }: Props) {
    const [resyncOpen, setResyncOpen] = useState(false);
    const { updateSmartCaptures } = useUpdateSmartCaptures();

    const byTopic = Object.fromEntries((conversation.smart_captures ?? []).map(sc => [sc.topic, sc.content]));
    const fieldByKey = Object.fromEntries(LPMAMA_CONFIG.map(f => [f.key, f]));
    const { crm_lead_id, crm_lead_name, crm_provider } = conversation;

    const saveTopic = async (topic: string, content: string) => {
        try {
            await updateSmartCaptures({ conversationId: conversation.id, captures: { [topic]: content } });
        } catch {
            throw new Error('Couldn’t save. Try again.');
        }
        if (crm_lead_id) setResyncOpen(true);
    };

    // SAYSO-718: notes appear only after the post-call review has checked them.
    if (conversation.smart_capture_status === 'reviewing') {
        return (
            <div className="conv-sc-reviewing" aria-busy="true" aria-label="Loading Smart Capture">
                <div className="conv-sc-grid">
                    {CAPTURE_DISPLAY_ORDER.map(key => (
                        <div key={key} className="conv-sc-card conv-sc-card--skeleton">
                            <div className="conv-sc-head">
                                <span className="conv-sc-badge">{fieldByKey[key].letter}</span>
                                <span className="conv-sc-label">{fieldByKey[key].label}</span>
                            </div>
                            <div className="conv-sc-skeleton-line" />
                            <div className="conv-sc-skeleton-line conv-sc-skeleton-line--short" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="conv-sc-grid">
                {CAPTURE_DISPLAY_ORDER.map(key => (
                    <LpmamaCard
                        key={key}
                        field={fieldByKey[key]}
                        value={byTopic[key] ?? ''}
                        canEdit={canEdit}
                        focusRequest={focusRequest?.topic === key ? focusRequest : null}
                        onSave={content => saveTopic(key, content)}
                    />
                ))}
            </div>
            {resyncOpen && crm_lead_id && (
                <CrmResyncModal
                    conversationId={conversation.id}
                    leadName={crm_lead_name ?? 'this lead'}
                    providerLabel={crm_provider ? getProvider(crm_provider).label : 'your CRM'}
                    onClose={() => setResyncOpen(false)}
                />
            )}
        </>
    );
}
