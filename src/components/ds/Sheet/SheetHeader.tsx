import type { ReactNode } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronLeft, X } from 'lucide-react';
import clsx from 'clsx';

export interface SheetHeaderProps {
    icon?: ReactNode;
    title: ReactNode;
    /** Adds a Back button on narrow screens (Settings detail header). It closes the sheet, like X. */
    showBack?: boolean;
    /** Disables Back and X, e.g. while a payment is in flight. */
    closeDisabled?: boolean;
}

export function SheetHeader({ icon, title, showBack = false, closeDisabled = false }: SheetHeaderProps) {
    return (
        <div className={clsx('ds-sheet__header', showBack && 'ds-sheet__header--with-back')}>
            {showBack && (
                <DialogPrimitive.Close className='ds-sheet__back' aria-label='Back' disabled={closeDisabled}>
                    <ChevronLeft size={20} />
                </DialogPrimitive.Close>
            )}
            <div className='ds-sheet__heading'>
                {icon && <span className='ds-sheet__icon'>{icon}</span>}
                <DialogPrimitive.Title className='ds-sheet__title'>{title}</DialogPrimitive.Title>
            </div>
            <DialogPrimitive.Close className='ds-sheet__close' aria-label='Close' disabled={closeDisabled}>
                <X size={16} />
            </DialogPrimitive.Close>
        </div>
    );
}
