import ManageBillingButton from '../ManageBillingButton';
import AnnualSwitchStatus from './AnnualSwitchStatus';

interface Props {
    /** The server's words for a charge that needs the bank's confirmation (3DS). */
    actionRequiredMessage: string | null;
}

export default function AnnualSwitchFailed({ actionRequiredMessage }: Props) {
    return (
        <AnnualSwitchStatus
            tone='error'
            title='Payment couldn’t be completed'
            description={
                actionRequiredMessage ??
                'Your plan is still monthly and you weren’t charged. Update your payment method to try again.'
            }
            footer={<ManageBillingButton variant='primary' className='annual-switch-status__action' />}
        />
    );
}
