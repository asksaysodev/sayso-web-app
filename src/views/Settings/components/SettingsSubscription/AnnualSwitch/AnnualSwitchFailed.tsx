import { Button } from '@/components/ds/Button';
import ManageBillingButton from '../ManageBillingButton';
import AnnualSwitchStatus from './AnnualSwitchStatus';

interface Props {
    /** The server's words for a charge that needs the bank's confirmation (3DS). */
    actionRequiredMessage: string | null;
    onRetry: () => void;
}

export default function AnnualSwitchFailed({ actionRequiredMessage, onRetry }: Props) {
    return (
        <AnnualSwitchStatus
            tone='error'
            title='Payment couldn’t be completed'
            description={
                actionRequiredMessage ??
                'Your plan is still monthly and you weren’t charged. Update your payment method to try again.'
            }
            footer={
                <div className='annual-switch-status__actions'>
                    <Button variant='secondary' onClick={onRetry}>
                        Try again
                    </Button>
                    <ManageBillingButton variant='primary' />
                </div>
            }
        />
    );
}
