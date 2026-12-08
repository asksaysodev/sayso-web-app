import type { AnnualSwitchPreview } from '@/views/Subscription/types';

type PaymentMethod = NonNullable<AnnualSwitchPreview['paymentMethod']>;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Visa ending in 4242". */
export const cardLabel = ({ brand, last4 }: PaymentMethod) => `${brand ? capitalize(brand) : 'Card'} ending in ${last4}`;

/** Whole hours of a monthly allowance in minutes, as the plan card shows them. */
export const allowanceHours = (minutes: number) => Math.floor(minutes / 60);
