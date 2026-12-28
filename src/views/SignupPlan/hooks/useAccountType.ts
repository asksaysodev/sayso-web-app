import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export type AccountType = 'individual' | 'team';

const STORAGE_KEY = 'sayso-pricing-account-type';

const toAccountType = (value: string | null): AccountType | null =>
    value === 'individual' || value === 'team' ? value : null;

const readStored = (): AccountType | null => {
    try {
        return toAccountType(sessionStorage.getItem(STORAGE_KEY));
    } catch {
        return null;
    }
};

/**
 * Which plans the pricing page shows: `?type=` in a link, else the last choice in this tab (kept
 * across a reload or a canceled Stripe checkout, whose return URL has no type), else team.
 */
export default function useAccountType(): [AccountType, (accountType: AccountType) => void] {
    const [searchParams] = useSearchParams();
    const [accountType, setAccountType] = useState<AccountType>(
        () => toAccountType(searchParams.get('type')) ?? readStored() ?? 'team',
    );

    const changeAccountType = (next: AccountType) => {
        setAccountType(next);
        try {
            sessionStorage.setItem(STORAGE_KEY, next);
        } catch {
            /* storage blocked: the choice just isn't remembered */
        }
    };

    return [accountType, changeAccountType];
}
