import { formatCents } from '../utils';
import './AnnualSwitchTotals.css';

interface Props {
    annualPriceInCents: number;
    creditInCents: number;
    dueTodayInCents: number | null;
}

/** Annual price, minus the credit for unused days, is what's due today. */
export default function AnnualSwitchTotals({ annualPriceInCents, creditInCents, dueTodayInCents }: Props) {
    return (
        <dl className='annual-switch-totals'>
            <div className='annual-switch-totals__row'>
                <dt>Annual plan</dt>
                <dd>{formatCents(annualPriceInCents)}</dd>
            </div>
            {creditInCents > 0 && (
                <div className='annual-switch-totals__row'>
                    <dt>Credit for unused days</dt>
                    <dd>−{formatCents(creditInCents)}</dd>
                </div>
            )}
            {dueTodayInCents !== null && (
                <div className='annual-switch-totals__row annual-switch-totals__row--due'>
                    <dt>Due today</dt>
                    <dd>{formatCents(dueTodayInCents)}</dd>
                </div>
            )}
        </dl>
    );
}
