import { ArrowRight } from 'lucide-react';
import { formatCents } from '../utils';
import './AnnualSwitchPlanCompare.css';

interface Props {
    planName: string;
    monthlyPriceInCents: number | null;
    annualPriceInCents: number;
}

export default function AnnualSwitchPlanCompare({ planName, monthlyPriceInCents, annualPriceInCents }: Props) {
    return (
        <div className='annual-switch-compare'>
            <div className='annual-switch-compare__plan'>
                <p className='annual-switch-compare__name'>{planName} Monthly</p>
                {monthlyPriceInCents !== null && (
                    <p className='annual-switch-compare__price'>{formatCents(monthlyPriceInCents)} / month</p>
                )}
            </div>
            <ArrowRight size={16} className='annual-switch-compare__arrow' aria-label='to' />
            <div className='annual-switch-compare__plan annual-switch-compare__plan--new'>
                <p className='annual-switch-compare__name'>{planName} Annual</p>
                <p className='annual-switch-compare__price'>{formatCents(annualPriceInCents)} / year</p>
            </div>
        </div>
    );
}
