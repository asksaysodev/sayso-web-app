import { Button, type ButtonVariant } from '@/components/ds/Button';
import useBillingPortal from '@/views/Subscription/hooks/useBillingPortal';

interface Props {
    variant?: ButtonVariant;
    className?: string;
}

export default function ManageBillingButton({ variant = 'secondary', className }: Props) {
    const { openBillingPortal, isPendingBillingPortal } = useBillingPortal();

    return (
        <Button variant={variant} className={className} onClick={openBillingPortal} loading={isPendingBillingPortal}>
            Manage billing
        </Button>
    );
}
