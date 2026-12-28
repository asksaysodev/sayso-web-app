import { CreditCard } from 'lucide-react';
import type { AnnualSwitchPreview } from '@/views/Subscription/types';
import useBillingPortal from '@/views/Subscription/hooks/useBillingPortal';
import { cardLabel } from './annualSwitchCopy';
import './AnnualSwitchPaymentMethod.css';

interface Props {
    paymentMethod: AnnualSwitchPreview['paymentMethod'];
    onManageBilling: () => void;
}

export default function AnnualSwitchPaymentMethod({ paymentMethod, onManageBilling }: Props) {
    const { openBillingPortal, isPendingBillingPortal } = useBillingPortal();

    return (
        <div className='annual-switch-payment'>
            <div className='annual-switch-payment__details'>
                <p className='annual-switch-payment__label'>Payment method</p>
                <p className='annual-switch-payment__card'>
                    <CreditCard size={16} aria-hidden />
                    {paymentMethod ? cardLabel(paymentMethod) : 'Add a payment method in Manage billing before you switch.'}
                </p>
            </div>
            <button
                type='button'
                className='annual-switch-payment__manage'
                onClick={() => {
                    onManageBilling();
                    openBillingPortal();
                }}
                disabled={isPendingBillingPortal}
            >
                Manage billing
            </button>
        </div>
    );
}
