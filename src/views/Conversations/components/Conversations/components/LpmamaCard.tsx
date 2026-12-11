import { useEffect, useRef } from 'react';
import clsx from 'clsx';
import { Check, CircleAlert, LoaderCircle, Pencil } from 'lucide-react';
import { useInlineEdit } from '@/components/ds/InlineEditField';
import type { LpmamaField } from '../constants/lpmama';

/** A new object each time a card should come into view and flash its highlight. */
export interface FocusRequest {
    topic: string;
    /** Wait this long before scrolling: the row may still be expanding. */
    delayMs: number;
}

interface Props {
    field: LpmamaField;
    value: string;
    canEdit: boolean;
    focusRequest?: FocusRequest | null;
    /** Persist the new value. Reject with an `Error` whose message is shown in the error state. */
    onSave: (value: string) => Promise<unknown>;
}

const FOCUS_MS = 1600;

export default function LpmamaCard({ field, value: savedValue, canEdit, focusRequest, onSave }: Props) {
    const { ref, value, error, isDirty, isEditing, isSaving, justSaved, save, startEditing, handleChange, handleBlur, handleKeyDown } =
        useInlineEdit<HTMLTextAreaElement>({ savedValue, onSave, multiline: true });

    const cardRef = useRef<HTMLDivElement>(null);

    // Scroll the card into view and highlight it for a moment. Focus goes to the card itself (not
    // the textarea) so a keyboard user lands on it without starting an edit. The highlight is a
    // class on the element, not state: it's a one-off effect, not something the render depends on.
    // The ring shows at once (it fades in with the row); the scroll waits for the row to finish
    // expanding, and the ring lasts FOCUS_MS from there.
    useEffect(() => {
        const card = cardRef.current;
        if (!focusRequest || !card) return;
        card.classList.add('conv-sc-card--focus');
        const scroll = setTimeout(() => {
            card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            card.focus({ preventScroll: true });
        }, focusRequest.delayMs);
        const unhighlight = setTimeout(() => card.classList.remove('conv-sc-card--focus'), focusRequest.delayMs + FOCUS_MS);
        return () => {
            clearTimeout(scroll);
            clearTimeout(unhighlight);
            card.classList.remove('conv-sc-card--focus');
        };
    }, [focusRequest]);

    // Grow with the content; the CSS max-height turns it into a scroll area.
    useEffect(() => {
        const textarea = ref.current;
        if (!textarea) return;
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    }, [value, isEditing, ref]);

    const action = isSaving ? (
        <LoaderCircle size={16} className="conv-sc-spinner" aria-label="Saving" />
    ) : isDirty || error ? (
        <>
            {error && <CircleAlert size={12} className="conv-sc-error-icon" aria-hidden />}
            <button
                type="button"
                className="conv-sc-save"
                onMouseDown={e => e.preventDefault()}
                onClick={() => void save()}
            >
                Save
            </button>
        </>
    ) : justSaved ? (
        <Check size={16} className="conv-sc-saved" aria-label="Saved" />
    ) : canEdit && !isEditing ? (
        <button type="button" className="conv-sc-edit" aria-label={`Edit ${field.label}`} onClick={startEditing}>
            <Pencil size={16} aria-hidden />
        </button>
    ) : null;

    return (
        <div
            ref={cardRef}
            tabIndex={-1}
            className={clsx(
                'conv-sc-card',
                !savedValue && !isEditing && 'conv-sc-card--empty',
                canEdit && 'conv-sc-card--editable',
                isEditing && 'conv-sc-card--editing',
                isSaving && 'conv-sc-card--saving',
                error && 'conv-sc-card--error',
            )}
        >
            <div className="conv-sc-head">
                <span className="conv-sc-badge">{field.letter}</span>
                <span className="conv-sc-label">{field.label}</span>
                {action}
            </div>
            {isEditing ? (
                <textarea
                    ref={ref}
                    className="conv-sc-textarea"
                    rows={1}
                    aria-label={field.label}
                    value={value}
                    readOnly={isSaving}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                />
            ) : (
                <div
                    className="conv-sc-val"
                    onClick={canEdit ? startEditing : undefined}
                >
                    {savedValue || 'Not captured'}
                </div>
            )}
            {error && <div className="conv-sc-error">{error}</div>}
        </div>
    );
}
