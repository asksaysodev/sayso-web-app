import { ListChecks } from 'lucide-react';
import type { ConversationNextStep } from '@/types/coach';

interface Props {
    nextSteps: ConversationNextStep[];
}

/** SAYSO-678: the post-call next steps as a list. First version shows the task only. */
export default function NextStepsTab({ nextSteps }: Props) {
    if (nextSteps.length === 0) {
        return <div className="conv-tab-empty">No next steps from this conversation.</div>;
    }

    return (
        <ul className="conv-ns-list">
            {nextSteps.map(step => (
                <li key={step.id} className="conv-ns-row">
                    <ListChecks size={16} className="conv-ns-icon" aria-hidden />
                    <span className="conv-ns-task">{step.task}</span>
                </li>
            ))}
        </ul>
    );
}
