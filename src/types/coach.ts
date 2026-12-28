/**
 * Coach session type definitions (conversations list and its nested relations).
 */

import { InsightRating } from "@/views/Conversations/types";

export type LeadType = 'buyer' | 'seller';

type FeatureType = 'cue' | 'recall';

// Conversations list (GET /conversations) — coach_sessions with nested relations
export interface ConversationInsight {
  id: string;
  session_id: string;
  message: string;
  lead_type: LeadType;
  feature: FeatureType;
  rating: InsightRating | null;
  created_at: string;
}

export interface ConversationPulse {
  id: string;
  session_id: string;
  zip_code: string | null;
  city: string | null;
  state: string | null;
  property_type: string | null;
  median_price: number | null;
  median_price_per_sqft: number | null;
  median_days_on_market: number | null;
  new_listings: number | null;
  market_dynamics: string | null;
  price_trend_direction: string | null;
  price_trend_change_percent: number | null;
  created_at: string;
}

export interface ConversationSmartCapture {
  id: string;
  session_id: string;
  topic: string;
  content: string;
  created_at: string;
}

/** SAYSO-712: one item of the post-call appointment list (removed items never reach the web-app). */
export interface ConversationAppointment {
  id: string;
  type: string;
  description: string | null;
  /** YYYY-MM-DD in the call's local time; null when no day was agreed */
  localDate: string | null;
  /** HH:mm, 24-hour; null when no time was agreed */
  localTime: string | null;
  timeZone: string | null;
  startsAtUtc: string | null;
  precision: 'exact' | 'day_only' | 'vague';
  tentative: boolean;
  calendarReady: boolean;
}

/**
 * SAYSO-678: one post-call next step (homework either side committed to). The server returns only
 * the visible ones (not removed, confidence above 0.7); the web app shows `task` for now.
 */
export interface ConversationNextStep {
  id: string;
  owner: 'agent' | 'lead';
  task: string;
  kind: string;
  due: string | null;
  localDate: string | null;
}

export interface ConversationOwner {
  accountId: string;
  name: string | null;
  lastname: string | null;
  email: string;
}

export interface ConversationItem {
  id: string;
  created_at: string;
  ended_at: string | null;
  duration_in_minutes: number | null;
  lead_type: LeadType | null;
  crm_lead_name: string | null;
  crm_lead_id: string | null;
  crm_provider: 'fub' | 'suresend' | null;
  summary: string | null;
  appointment_booked: boolean | null;
  insights: ConversationInsight[];
  pulse: ConversationPulse[];
  smart_captures: ConversationSmartCapture[];
  /**
   * SAYSO-718: 'reviewing' while the post-call review checks the Smart Capture notes (smart_captures
   * is empty meanwhile); a conversation_updated event brings 'ready' and the reviewed notes. Absent
   * on older servers = ready.
   */
  smart_capture_status?: 'reviewing' | 'ready';
  /** SAYSO-712: post-call appointment list; null/absent = never extracted (older or legacy sessions). */
  appointments?: ConversationAppointment[] | null;
  /** SAYSO-678: post-call next steps; null/absent = never extracted, or still reviewing. */
  next_steps?: ConversationNextStep[] | null;
  owner?: ConversationOwner | null;
}

export interface GetConversationsResponse {
  conversations: ConversationItem[];
  total: number;
  hasNextPage: boolean;
  page: number;
}
