import { Button } from '@/components/ds/Button';
import AnnualSwitchStatus from './AnnualSwitchStatus';

interface Props {
    message: string;
    onClose: () => void;
}

/** The server refused for good (no billing access): trying again won't help. */
export default function AnnualSwitchBlocked({ message, onClose }: Props) {
    return (
        <AnnualSwitchStatus
            tone='error'
            title='You can’t switch this plan'
            description={message}
            footer={
                <Button onClick={onClose} className='annual-switch-status__action'>
                    Back to subscription
                </Button>
            }
        />
    );
}
