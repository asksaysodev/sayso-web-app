import { Button } from '@/components/ds/Button';
import AnnualSwitchStatus from './AnnualSwitchStatus';

interface Props {
    isRetrying: boolean;
    onRetry: () => void;
}

export default function AnnualSwitchPreviewError({ isRetrying, onRetry }: Props) {
    return (
        <AnnualSwitchStatus
            tone='error'
            title='We couldn’t load your price'
            description='Try again to see your annual price, credit, and total due today.'
            footer={
                <Button onClick={onRetry} loading={isRetrying} className='annual-switch-status__action'>
                    Try again
                </Button>
            }
        />
    );
}
