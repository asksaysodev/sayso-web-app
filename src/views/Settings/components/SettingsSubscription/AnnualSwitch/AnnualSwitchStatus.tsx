import type { ReactNode } from 'react';
import { AlertCircle, Check, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import StepHeading from '../RetentionFlow/StepHeading';
import StepLayout from '../RetentionFlow/StepLayout';
import './AnnualSwitchStatus.css';

export type AnnualSwitchStatusTone = 'loading' | 'error' | 'success';

interface Props {
    tone: AnnualSwitchStatusTone;
    title: string;
    description: string;
    footer?: ReactNode;
    children?: ReactNode;
}

const ICONS = { loading: Loader2, error: AlertCircle, success: Check };

/** One state of the switch: a tinted icon, a heading, then details and a single action. */
export default function AnnualSwitchStatus({ tone, title, description, footer, children }: Props) {
    const Icon = ICONS[tone];

    return (
        <StepLayout isCompact footer={footer}>
            <div className='annual-switch-status' role={tone === 'error' ? 'alert' : 'status'}>
                <span className={clsx('annual-switch-status__icon', `annual-switch-status__icon--${tone}`)} aria-hidden>
                    <Icon size={20} />
                </span>
                <StepHeading title={title} description={description} />
            </div>
            {children}
        </StepLayout>
    );
}
