import apiClient from "@/config/axios";
import type { GetPricingPlansResponse } from "../types";

export default async function getSubscriptionPlans(): Promise<GetPricingPlansResponse> {
    const response = await apiClient.get('/pricing/plans');

    if (!response?.data) {
        throw new Error('Failed to fetch subscription plans');
    }

    return response?.data
}

/**
 * One definition of the plans query, so the sign-up prefetch (/signup, before the account
 * exists — the endpoint is public) and the plan step (/signup/plan) share a cache entry.
 */
export const subscriptionPlansQuery = {
    queryKey: ['subscription-plans'] as const,
    queryFn: getSubscriptionPlans,
};
