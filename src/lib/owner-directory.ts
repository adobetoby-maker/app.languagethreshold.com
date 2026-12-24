// Owner user directory: filter, sort, page and CSV. Pure and client-safe (no secrets, no network).
import { z } from "zod";
import { assessmentCsv } from "./assessments/export";
import { dayKeys } from "./owner-analytics";
import type { OwnerUser } from "./owner-users";

export const DIRECTORY_FILTERS = [
  "all",
  "paid",
  "active30",
  "active7",
  "inactive30",
  "signed_no_practice",
  "never_signed_in",
  "no_practice",
  "new7",
  "new30",
  "confirmed",
  "trialing",
  "subscription_active",
  "no_subscription",
  "free",
  "disabled",
  "unconfirmed", "adult", "junior", "team_learner", "team_admin", "team_both", "no_team", "spanish", "portuguese", "japanese", "no_language",
] as const;
export const DIRECTORY_SORTS = ["created", "last_sign_in", "activity"] as const;
export type DirectoryFilter = (typeof DIRECTORY_FILTERS)[number];
export type DirectorySort = (typeof DIRECTORY_SORTS)[number];
export const DIRECTORY_PAGE_SIZE = 50;
export const DIRECTORY_FILTER_LABELS: Record<DirectoryFilter, string> = {
  all: "All accounts",
  paid: "Subscription recorded (active, trialing or past due)",
  active30: "Practiced in 30 days",
  active7: "Practiced in 7 days",
  inactive30: "Last practiced over 30 days ago",
  signed_no_practice: "Signed in, no recorded practice",
  never_signed_in: "Never signed in, no recorded practice",
  no_practice: "No recorded practice",
  new7: "Registered in 7 days",
  new30: "Registered in 30 days",
  confirmed: "Email confirmed",
  trialing: "Trialing subscription",
  subscription_active: "Active subscription status",
  no_subscription: "No recorded subscription status",
  free: "Free access",
  disabled: "Disabled",
  unconfirmed: "Email unconfirmed",
  adult: "Adult accounts", junior: "Junior accounts", team_learner: "Team learners only", team_admin: "Team administrators only", team_both: "Learners and administrators", no_team: "No active team membership", spanish: "Spanish", portuguese: "Portuguese", japanese: "Japanese", no_language: "No saved language",
};
export const DIRECTORY_SORT_LABELS: Record<DirectorySort, string> = {
  created: "Newest accounts",
  last_sign_in: "Last sign-in",
  activity: "Most practice (30 days)",
};

export const directoryQuery = z.object({
  search: z.string().trim().max(160).default(""),
  page: z.coerce.number().int().min(0).max(100000).default(0),
  filter: z.enum(DIRECTORY_FILTERS).default("all"),
  sort: z.enum(DIRECTORY_SORTS).default("created"),
});
export type DirectoryQuery = z.infer<typeof directoryQuery>;

const PAID = new Set(["active", "trialing", "past_due"]);
const time = (value: string | null | undefined) => {
  const t = value ? Date.parse(value) : NaN;
  return Number.isFinite(t) ? t : 0;
};
export const isDisabled = (u: Pick<OwnerUser, "bannedUntil">, now = Date.now()) =>
  time(u.bannedUntil) > now;

export function accountStatus(u: Partial<OwnerUser>, now = Date.now()) {
  if (isDisabled({ bannedUntil: u.bannedUntil ?? null }, now)) return "Disabled";
  if (!u.confirmed) return "Email unconfirmed";
  return "Active";
}

export const ENGAGEMENT_FILTERS = [
  "active7", "active30", "inactive30", "signed_no_practice", "never_signed_in",
  "no_practice", "new7", "new30", "confirmed", "unconfirmed",
  "subscription_active", "trialing", "no_subscription", "adult", "junior", "team_learner", "team_admin", "team_both", "no_team", "spanish", "portuguese", "japanese", "no_language",
] as const satisfies readonly DirectoryFilter[];
export type EngagementFilter = (typeof ENGAGEMENT_FILTERS)[number];
export type EngagementSummary = { total: number; counts: Record<EngagementFilter, number>; truncated: boolean; unknownHistory: number };
const recent = (value: string | null | undefined, days: number, now: number) =>
  time(value) > 0 && time(value) <= now && time(value) >= now - days * 86400000;
const practiced = (u: Partial<OwnerUser>) =>
  time(u.lastPracticeAt) > 0 || (u.activeDays30d ?? 0) > 0 || (u.activeSeconds30d ?? 0) > 0;

export function matchesFilter(u: Partial<OwnerUser>, filter: DirectoryFilter, now = Date.now()) {
  switch (filter) {
    case "adult": return !u.email?.endsWith("@kids.languagethreshold.app");
    case "junior": return !!u.email?.endsWith("@kids.languagethreshold.app");
    case "team_learner": return u.membership === "learner";
    case "team_admin": return u.membership === "admin";
    case "team_both": return u.membership === "both";
    case "no_team": return u.membership === "none";
    case "spanish": return /^(spanish|es)$/i.test(u.language ?? "");
    case "portuguese": return /^(portuguese|pt)$/i.test(u.language ?? "");
    case "japanese": return /^(japanese|ja)$/i.test(u.language ?? "");
    case "no_language": return u.language === "";
    case "all":
      return true;
    case "paid":
      return PAID.has(u.subscriptionStatus ?? "none");
    case "active30":
      return recent(u.lastPracticeAt, 30, now) || (u.activeDays30d ?? 0) > 0 || (u.activeSeconds30d ?? 0) > 0;
    case "active7":
      return recent(u.lastPracticeAt, 7, now);
    case "inactive30":
      return time(u.lastPracticeAt) > 0 && time(u.lastPracticeAt) < now - 30 * 86400000 &&
        !matchesFilter(u, "active30", now);
    case "signed_no_practice":
      return u.practiceHistoryKnown !== false && !practiced(u) && time(u.lastSignInAt) > 0;
    case "never_signed_in":
      return u.practiceHistoryKnown !== false && !practiced(u) && time(u.lastSignInAt) === 0;
    case "no_practice":
      return u.practiceHistoryKnown !== false && !practiced(u);
    case "new7":
      return recent(u.createdAt, 7, now);
    case "new30":
      return recent(u.createdAt, 30, now);
    case "confirmed":
      return !!u.confirmed;
    case "subscription_active":
      return u.subscriptionStatus === "active";
    case "trialing":
      return u.subscriptionStatus === "trialing";
    case "no_subscription":
      return !u.subscriptionStatus || u.subscriptionStatus === "none";
    case "free":
      return !!u.freeActive;
    case "disabled":
      return isDisabled({ bannedUntil: u.bannedUntil ?? null }, now);
    case "unconfirmed":
      return !u.confirmed;
  }
}

export function engagementSummary(users: OwnerUser[], truncated: boolean, now = Date.now()): EngagementSummary {
  const counts = Object.fromEntries(ENGAGEMENT_FILTERS.map((filter) => [
    filter, users.filter((u) => matchesFilter(u, filter, now)).length,
  ])) as Record<EngagementFilter, number>;
  return { total: users.length, counts, truncated, unknownHistory: users.filter(u => u.practiceHistoryKnown === false).length };
}

export function sortUsers<T extends Partial<OwnerUser>>(users: T[], sort: DirectorySort): T[] {
  const key = (u: T) =>
    sort === "activity"
      ? (u.activeSeconds30d ?? 0)
      : sort === "last_sign_in"
        ? time(u.lastSignInAt)
        : time(u.createdAt);
  return [...users].sort(
    (a, b) =>
      key(b) - key(a) ||
      time(b.createdAt) - time(a.createdAt) ||
      String(a.id).localeCompare(String(b.id)),
  );
}

export function filterDirectory<T extends Partial<OwnerUser>>(
  users: T[],
  query: Pick<DirectoryQuery, "filter" | "sort">,
  now = Date.now(),
): T[] {
  return sortUsers(
    users.filter((u) => matchesFilter(u, query.filter, now)),
    query.sort,
  );
}

export function directoryPage<T extends Partial<OwnerUser>>(
  users: T[],
  query: DirectoryQuery,
  now = Date.now(),
) {
  const matched = filterDirectory(users, query, now);
  const start = query.page * DIRECTORY_PAGE_SIZE;
  return {
    users: matched.slice(start, start + DIRECTORY_PAGE_SIZE),
    total: matched.length,
    page: query.page,
    pageSize: DIRECTORY_PAGE_SIZE,
  };
}

/** Spreadsheet-safe CSV (formula prefixes neutralized) of the columns the owner asked for. */
export function ownerUsersCsv(users: Partial<OwnerUser>[], now = Date.now()) {
  return assessmentCsv([
    ["Email", "Name", "Created", "Last sign-in", "Status"],
    ...users.map((u) => [
      u.email ?? "",
      u.displayName ?? "",
      u.createdAt ?? "",
      u.lastSignInAt ?? "",
      accountStatus(u, now),
    ]),
  ]);
}

/** Sign-ups per UTC day in the range; older accounts are ignored. */
export function signupsByDay(users: Partial<OwnerUser>[], range: number, today = new Date()) {
  const keys = dayKeys(range, today);
  const counts = new Map(keys.map((k) => [k, 0]));
  for (const u of users) {
    const t = time(u.createdAt);
    const day = t ? new Date(t).toISOString().slice(0, 10) : "";
    if (counts.has(day)) counts.set(day, counts.get(day)! + 1);
  }
  return keys.map((date) => ({ date, count: counts.get(date)! }));
}
