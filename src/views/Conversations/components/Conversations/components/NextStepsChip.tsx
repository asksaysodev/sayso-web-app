import { ListChecks } from 'lucide-react';

interface Props {
    count: number;
    onOpen: () => void;
}

/**
 * SAYSO-678 on the conversation row: "Next steps" plus how many there are. Nothing for 0, no
 * counter for 1. Clicking opens the conversation on the Next Steps tab.
 */
export default function NextStepsChip({ count, onOpen }: Props) {
    if (count <= 0) return null;

    return (
        <button
            type="button"
            className={count > 1 ? 'conv-next-steps conv-next-steps--count' : 'conv-next-steps'}
            onClick={e => {
                e.stopPropagation();
                onOpen();
            }}
            onKeyDown={e => e.stopPropagation()}
        >
            <ListChecks size={14} aria-hidden />
            Next steps
            {count > 1 && <span className="conv-next-steps-count">{count}</span>}
        </button>
    );
}
