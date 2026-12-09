import type { ReactNode } from 'react';
import { Drawer } from '@animate-ui/react/primitives/base-ui/drawer';
import { X } from 'lucide-react';

export interface SheetHeaderProps {
    icon?: ReactNode;
    title: ReactNode;
}

export function SheetHeader({ icon, title }: SheetHeaderProps) {
    return (
        <div className='ds-sheet__header'>
            <div className='ds-sheet__heading'>
                {icon && <span className='ds-sheet__icon'>{icon}</span>}
                <Drawer.Title className='ds-sheet__title'>{title}</Drawer.Title>
            </div>
            <Drawer.Close className='ds-sheet__close' aria-label='Close'>
                <X size={16} />
            </Drawer.Close>
        </div>
    );
}
