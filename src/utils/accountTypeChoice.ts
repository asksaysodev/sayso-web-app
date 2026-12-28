export type AccountType = 'individual' | 'team';

const STORAGE_KEY = 'sayso-pricing-account-type';

export const toAccountType = (value: string | null): AccountType | null =>
    value === 'individual' || value === 'team' ? value : null;

export const getAccountTypeChoice = (): AccountType | null => {
    try {
        return toAccountType(sessionStorage.getItem(STORAGE_KEY));
    } catch {
        return null;
    }
};

/** Kept for this tab, so it survives sign-up, a reload and a canceled Stripe checkout. */
export const saveAccountTypeChoice = (accountType: AccountType) => {
    try {
        sessionStorage.setItem(STORAGE_KEY, accountType);
    } catch {
        /* storage blocked: the choice just isn't remembered */
    }
};
