import type { ConversationNextStep } from '@/types/coach';

interface Props {
    nextSteps: ConversationNextStep[];
    /** The viewer's own conversation: the agent's card is titled "You", otherwise "Agent". */
    isOwn: boolean;
    /** The post-call review is still running: next steps come from it. */
    reviewing?: boolean;
}

/**
 * SAYSO-678: the post-call next steps in two cards, styled like the Smart Capture cards: the
 * agent's on the left, the lead's on the right; they stack (agent first) when the tab is narrow.
 * Each list keeps the order the call produced.
 */
export default function NextStepsTab({ nextSteps, isOwn, reviewing = false }: Props) {
    if (reviewing) {
        return (
            <div className="conv-ns-grid" aria-busy="true" aria-label="Loading next steps">
                {[isOwn ? 'You' : 'Agent', 'Lead'].map(title => (
                    <section key={title} className="conv-sc-card conv-sc-card--skeleton">
                        <div className="conv-sc-head">
                            <h3 className="conv-sc-label">{title}</h3>
                        </div>
                        <div className="conv-sc-skeleton-line" />
                        <div className="conv-sc-skeleton-line conv-sc-skeleton-line--short" />
                    </section>
                ))}
            </div>
        );
    }

    if (nextSteps.length === 0) {
        return <div className="conv-tab-empty">No next steps from this conversation.</div>;
    }

    const groups = [
        { key: 'agent', title: isOwn ? 'You' : 'Agent', steps: nextSteps.filter(step => step.owner !== 'lead') },
        { key: 'lead', title: 'Lead', steps: nextSteps.filter(step => step.owner === 'lead') },
    ];

    return (
        <div className="conv-ns-grid">
            {groups.map(group => (
                <section
                    key={group.key}
                    className={group.steps.length ? 'conv-sc-card' : 'conv-sc-card conv-sc-card--empty'}
                    aria-label={group.title}
                >
                    <div className="conv-sc-head">
                        <h3 className="conv-sc-label">{group.title}</h3>
                    </div>
                    {group.steps.length ? (
                        <ul className="conv-ns-list">
                            {group.steps.map(step => <li key={step.id}>{step.task}</li>)}
                        </ul>
                    ) : (
                        <div className="conv-sc-val">Nothing for now</div>
                    )}
                </section>
            ))}
        </div>
    );
}
