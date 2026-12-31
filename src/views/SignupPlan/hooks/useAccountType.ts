import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { type AccountType, getAccountTypeChoice, saveAccountTypeChoice, toAccountType } from '@/utils/accountTypeChoice';

/**
 * Which plans the pricing page shows: `?type=` in the URL, else this tab's last choice (App saves
 * a link's `?type=` there from any page, so it survives sign-up), else individual.
 */
export default function useAccountType(): [AccountType, (accountType: AccountType) => void] {
    const [searchParams, setSearchParams] = useSearchParams();
    const [accountType, setAccountType] = useState<AccountType>(
        () => toAccountType(searchParams.get('type')) ?? getAccountTypeChoice() ?? 'individual',
    );

    const changeAccountType = (next: AccountType) => {
        setAccountType(next);
        saveAccountTypeChoice(next);
        // The link's type would win over the new choice on a reload.
        if (!searchParams.has('type')) return;
        const params = new URLSearchParams(searchParams);
        params.delete('type');
        setSearchParams(params, { replace: true });
    };

    return [accountType, changeAccountType];
}
