import { useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { Dialog, DialogPortal } from '@/components/ui/dialog';
import { ModalContentContext } from './ModalContentContext';
import './Modal.css';

export interface ModalProps extends Pick<ComponentPropsWithoutRef<typeof DialogPrimitive.Content>, 'aria-describedby' | 'onOpenAutoFocus'> {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    hideClose?: boolean;
    className?: string;
    children: ReactNode;
}

/**
 * Overlay + centered container. Must contain a `ModalHeader` (or a Radix `Title`) so the dialog is labelled.
 * Pass `aria-describedby={undefined}` when the header has no description.
 */
export function Modal({ open, onOpenChange, hideClose = false, className, children, ...contentProps }: ModalProps) {
    const [content, setContent] = useState<HTMLElement | null>(null);

    // Escape closes an open Sheet first, not the modal under it.
    const handleEscapeKeyDown = (event: KeyboardEvent) => {
        if (content?.querySelector('.ds-sheet')) event.preventDefault();
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogPortal>
                <DialogPrimitive.Overlay className='ds-modal-overlay' />
                <DialogPrimitive.Content
                    ref={setContent}
                    className={clsx('ds-modal', className)}
                    onEscapeKeyDown={handleEscapeKeyDown}
                    {...contentProps}
                >
                    <ModalContentContext value={content}>{children}</ModalContentContext>
                    {!hideClose && (
                        <DialogPrimitive.Close className='ds-modal__close' aria-label='Close'>
                            <X size={20} />
                        </DialogPrimitive.Close>
                    )}
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}
