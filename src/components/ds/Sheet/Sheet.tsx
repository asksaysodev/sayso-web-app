import { use, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { Drawer } from '@animate-ui/react/primitives/base-ui/drawer';
import { ModalContentContext } from '@/components/ds/Modal/ModalContentContext';
import './Sheet.css';

export interface SheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    side?: 'left' | 'right';
    className?: string;
    children: ReactNode;
}

/** The drawer traps focus itself. A `Modal` around it would wrap Tab to the modal's first control instead. */
const keepTabInSheet = (event: KeyboardEvent) => {
    if (event.key === 'Tab') event.stopPropagation();
};

/**
 * Full-height panel pinned to the right (or left) edge, over a blurred overlay. Must contain a `SheetHeader` (or a
 * `Drawer.Title`) so the dialog is labelled.
 *
 * Animate UI's Base UI drawer: the panel slides in from its edge with a small overshoot, the overlay's tint and blur
 * fade in with it, and it can be swiped back toward its edge to close. Reduced motion fades it in place.
 *
 * Inside a `Modal` it portals into the modal's content: Radix blocks clicks and focus on everything outside it.
 */
export function Sheet({ open, onOpenChange, side = 'right', className, children }: SheetProps) {
    const modalContent = use(ModalContentContext);

    return (
        <Drawer.Root open={open} onOpenChange={(next) => onOpenChange(next)} swipeDirection={side}>
            <Drawer.Portal container={modalContent ?? undefined}>
                <Drawer.Backdrop className='ds-sheet-overlay' />
                <Drawer.Viewport onKeyDown={keepTabInSheet}>
                    <Drawer.Popup className={clsx('ds-sheet', side === 'left' && 'ds-sheet--left', className)}>
                        {children}
                    </Drawer.Popup>
                </Drawer.Viewport>
            </Drawer.Portal>
        </Drawer.Root>
    );
}
