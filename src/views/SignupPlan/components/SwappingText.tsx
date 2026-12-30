import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import clsx from 'clsx';

interface Props {
    text: string;
}

/**
 * Swaps to a new text letter by letter: each changed letter slides up and blurs out while the new
 * one slides in, and its width glides so the text grows or shrinks smoothly.
 *
 * Same animation as Animate UI's Swapping Text. Theirs measures letters from the computed `font`,
 * which browsers leave empty under AuthLayout's `font-variation-settings`, so the width jumped.
 */
export default function SwappingText({ text }: Props) {
    const lettersRef = useRef<HTMLSpanElement>(null);
    const [swap, setSwap] = useState({ id: 0, from: text, to: text });
    if (text !== swap.to) setSwap({ id: swap.id + 1, from: swap.to, to: text });

    // Real letter widths for the keyframes, set before paint. In em, so they survive a font-size breakpoint.
    useLayoutEffect(() => {
        lettersRef.current?.querySelectorAll<HTMLElement>('.swappingSlot').forEach((slot) => {
            const fontSize = parseFloat(getComputedStyle(slot).fontSize) || 16;
            const width = (selector: string) =>
                `${(slot.querySelector(selector)?.getBoundingClientRect().width ?? 0) / fontSize}em`;
            slot.style.setProperty('--swap-from', width('.swappingOut'));
            slot.style.setProperty('--swap-to', width('.swappingIn'));
        });
    }, [swap.id]);

    const from = Array.from(swap.from);
    const to = Array.from(swap.to);
    const slots = Array.from({ length: Math.max(from.length, to.length) }, (_, i) => ({
        out: from[i],
        in: to[i],
        changed: from[i] !== to[i],
    }));

    return (
        <span className="swappingText">
            <span className="sr-only">{text}</span>
            <span ref={lettersRef} className="swappingLetters" aria-hidden="true">
                {slots.map((slot, i) => {
                    const key = `${swap.id}-${i}`;
                    if (!slot.changed) return <span key={key}>{slot.in}</span>;
                    const order = slots.slice(0, i).filter((previous) => previous.changed).length;
                    return (
                        <span
                            key={key}
                            className={clsx('swappingSlot', !slot.in && 'swappingSlot--removed')}
                            style={{ '--swap-order': order } as CSSProperties}
                        >
                            {slot.out && <span className="swappingOut">{slot.out}</span>}
                            {slot.in && <span className="swappingIn">{slot.in}</span>}
                        </span>
                    );
                })}
            </span>
        </span>
    );
}
