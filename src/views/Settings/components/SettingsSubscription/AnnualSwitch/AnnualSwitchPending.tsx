import { Button } from '@/components/ds/Button';
import type { AnnualSwitchPreview } from '@/views/Subscription/types';
import { formatCents } from '../utils';
import AnnualSwitchStatus from './AnnualSwitchStatus';
import { cardLabel } from './annualSwitchCopy';

interface Props {
    preview: AnnualSwitchPreview;
}

const chargeDescription = ({ dueTodayInCents, paymentMethod }: AnnualSwitchPreview) => {
    if (!dueTodayInCents || !paymentMethod) return 'We’re processing your switch. Please keep this window open.';
    return `We’re charging ${formatCents(dueTodayInCents)} to ${cardLabel(paymentMethod)}. Please keep this window open.`;
};

export default function AnnualSwitchPending({ preview }: Props) {
    return (
        <AnnualSwitchStatus
            tone='loading'
            title='Processing your payment'
            description={chargeDescription(preview)}
            footer={<Button disabled className='annual-switch-status__action'>Processing payment…</Button>}
        />
    );
}
