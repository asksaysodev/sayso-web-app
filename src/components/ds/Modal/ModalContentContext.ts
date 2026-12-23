import { createContext } from 'react';

/** The open `Modal`'s content element, or null outside a modal. `Sheet` portals into it. */
export const ModalContentContext = createContext<HTMLElement | null>(null);
