export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP";

export interface Profile {
  id: string;
  display_name: string | null;
  preferred_currency: CurrencyCode;
  timezone: string;
  locale: string | null;
  active_challenge_id: string | null;
}

export interface Challenge {
  id: string;
  name: string;
  template_key: string;
  template_version?: number;
  currency: CurrencyCode;
  currency_exponent?: number;
  timezone: string;
  start_date: string;
  end_date: string;
  minimum_amount_minor: number;
  increment_minor: number;
  slot_count: number;
  origin_key?: string | null;
  revision: number;
  archived_at?: string | null;
  created_at?: string;
  user_id?: string;
}

export interface SavingsEntry {
  id: string;
  slot_number: number;
  amount_minor: number;
  saved_on: string;
  created_at?: string;
  challenge_id?: string;
}

export interface ChallengeSummary {
  targetMinor: number;
  totalSavedMinor: number;
  completedSlots: number;
  remainingSlots: number;
  remainingMinor: number;
  percent: number;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  version?: number;
  achieved: boolean;
  earnedOn: string | null;
}

export interface StreakSummary {
  currentStreak: number;
  currentEndDate: string | null;
  longestStreak: number;
  savingDays: number;
}

export type ChallengeStatusCode = "active" | "upcoming" | "past-due" | "completed" | "archived";

export interface ActionState {
  ok: boolean;
  status: string;
  message?: string;
  close?: boolean;
  displayName?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  redirectTo?: string;
}

export interface SectionsBootstrapData {
  greetingName: string;
  challenge: Challenge;
  entries: SavingsEntry[];
  updatedAt: number;
}

export interface DashboardExtras {
  challenges: Challenge[];
  deletion: { scheduled: boolean; purgeAfter: string | null };
  acknowledged: string[];
  updatedAt: number;
}
