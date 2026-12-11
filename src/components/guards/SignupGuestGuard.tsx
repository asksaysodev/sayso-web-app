import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';

import useHasSubscription from '@/hooks/useHasSubscription';
import getPostSignupPath from '@/utils/getPostSignupPath';
import GuestGuard from './GuestGuard';

interface Props {
    children: ReactNode;
}

/**
 * GuestGuard for /signup: the session that sign-up creates continues the flow.
 * A subscriber who is already signed in ("Get Sayso" on asksayso.com) goes to the dashboard
 * instead: /signup/plan would send them on to subscription settings (SAYSO-729).
 */
export default function SignupGuestGuard({ children }: Props) {
    const [searchParams] = useSearchParams();
    const hasSubscription = useHasSubscription();
    const redirectTo = hasSubscription ? '/' : getPostSignupPath(searchParams.get('invite'));

    return <GuestGuard redirectTo={redirectTo}>{children}</GuestGuard>;
}
