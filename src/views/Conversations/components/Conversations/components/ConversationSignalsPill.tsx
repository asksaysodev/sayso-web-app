import clsx from 'clsx';
import type { ConversationSmartCapture } from '@/types/coach';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import { LPMAMA_CONFIG } from '../constants/lpmama';
import TooltipArrow from './ConversationSignalsTooltipArrow';

interface Props {
    smartCaptures: ConversationSmartCapture[];
    /** SAYSO-718: the post-call review is still checking Smart Capture. */
    reviewing?: boolean;
}

/**
 * The Smart Capture bubbles of this call, with the captured ones highlighted. Every account has
 * the LPMAMA set today; per-company bubble sets come later (P-SAYSO-31 milestone 12).
 */
export default function ConversationSignalsPill({ smartCaptures, reviewing = false }: Props) {
    const capturedTopics = new Set(smartCaptures.map(sc => sc.topic));

    return (
        <TooltipProvider delayDuration={150}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <div className="conv-signals" aria-busy={reviewing || undefined}>
                        {LPMAMA_CONFIG.map((field) => (
                            <span
                                key={field.key}
                                className={clsx('conv-signals-item', reviewing ? 'conv-signals-item--pending' : capturedTopics.has(field.key) && 'conv-signals-item--on')}
                            >
                                {field.letter}
                            </span>
                        ))}
                    </div>
                </TooltipTrigger>
                <TooltipContent>Smart Capture<TooltipArrow /></TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}
