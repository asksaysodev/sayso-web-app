import clsx from 'clsx';
import { AvatarGroup, AvatarGroupTooltip, AvatarGroupTooltipArrow } from '@animate-ui/react/primitives/avatar-group';
import type { ConversationSmartCapture } from '@/types/coach';
import { LPMAMA_CONFIG } from '../constants/lpmama';

interface Props {
    smartCaptures: ConversationSmartCapture[];
    /** SAYSO-718: the post-call review is still checking Smart Capture. */
    reviewing?: boolean;
    /** Clicking a ball opens the conversation on Smart Capture with that topic's card in focus. */
    onOpen?: (topic: string) => void;
}

/**
 * The Smart Capture bubbles of this call, captured ones highlighted. Every account has the LPMAMA
 * set today; per-company bubble sets come later (P-SAYSO-31 milestone 12). Hovering a bubble lifts
 * it and the shared tooltip slides over with what was captured (Animate UI avatar group).
 */
export default function ConversationSignalsPill({ smartCaptures, reviewing = false, onOpen }: Props) {
    if (reviewing) {
        return (
            <div className="conv-signals conv-signals--bare" aria-busy="true">
                {LPMAMA_CONFIG.map(field => (
                    <span key={field.key} className="conv-signals-item conv-signals-item--pending">{field.letter}</span>
                ))}
            </div>
        );
    }

    const captured = Object.fromEntries(smartCaptures.map(sc => [sc.topic, sc.content]));

    // The hovered ball lifts 20% (about 6px of its 30px), but the tooltip is placed from where the
    // ball sat before the lift: 18px leaves a clear gap between the arrow and the lifted ball.
    return (
        <AvatarGroup className="conv-signals conv-signals--group" invertOverlap translate="-20%" sideOffset={18}>
            {LPMAMA_CONFIG.map(field => {
                const content = captured[field.key];
                return (
                    <span
                        key={field.key}
                        className={clsx('conv-signals-item', content && 'conv-signals-item--on', onOpen && 'conv-signals-item--link')}
                        onClick={onOpen && (e => {
                            e.stopPropagation();
                            onOpen(field.key);
                        })}
                    >
                        {field.letter}
                        <AvatarGroupTooltip className="conv-signals-tooltip">
                            <AvatarGroupTooltipArrow className="conv-signals-tooltip-arrow" />
                            <span className="conv-signals-tooltip-label">{field.label}</span>
                            <span className={clsx('conv-signals-tooltip-text', !content && 'conv-signals-tooltip-text--empty')}>
                                {content || 'Not captured'}
                            </span>
                        </AvatarGroupTooltip>
                    </span>
                );
            })}
        </AvatarGroup>
    );
}
