// Server-only: reads the whole owner directory through the existing paged RPC
// (platform_user_directory, 50 per page) so filters and sorts need no new migration.
import { requireCurrentTeamRequest, TeamOperationError, type TeamDb } from "./team-server";
import type { OwnerUser } from "./owner-users";

/** 100 pages × 50 = the newest 5,000 accounts; beyond that the result says it is truncated. */
export const DIRECTORY_MAX_PAGES = 100;
const CONCURRENCY = 4;

type Page = { users?: OwnerUser[]; total?: number };

async function readPage(db: TeamDb, search: string, page: number): Promise<Page> {
  const result = await db.rpc("platform_user_directory", { p_search: search, p_page: page });
  if (result.error) throw result.error;
  requireCurrentTeamRequest(db);
  return (result.data ?? {}) as Page;
}

export async function loadDirectoryUsers(db: TeamDb, search: string, includeDetails = true) {
  const first = await readPage(db, search, 0);
  const total = Number(first.total ?? 0);
  if (!Number.isFinite(total) || total < 0)
    throw new TeamOperationError("The account directory could not be read.", 503);
  const pages = Math.min(Math.ceil(total / 50), DIRECTORY_MAX_PAGES);
  const byId = new Map<string, OwnerUser>();
  for (const user of first.users ?? []) byId.set(user.id, user);
  for (let start = 1; start < pages; start += CONCURRENCY) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, pages - start) }, (_, i) =>
        readPage(db, search, start + i),
      ),
    );
    for (const page of batch) for (const user of page.users ?? []) byId.set(user.id, user);
  }
  const users = [...byId.values()];
  if (!includeDetails) return { users, total, truncated: total > DIRECTORY_MAX_PAGES * 50 };
  // The existing directory RPC reports practice within 30 days only. Recover
  // older activity before classifying accounts as never having practiced.
  const missing = users.filter((u) => !u.lastPracticeAt);
  for (const u of missing) u.practiceHistoryKnown = false;
  for (let start = 0; start < Math.min(missing.length, 250); start += CONCURRENCY) {
    await Promise.all(missing.slice(start, Math.min(start + CONCURRENCY, 250)).map(async (u) => {
      const result = await db.from("platform_activity_intervals").select("started_at")
        .eq("user_id", u.id).order("started_at", { ascending: false }).limit(1).maybeSingle();
      if (!result.error) {
        u.lastPracticeAt = result.data?.started_at ?? null;
        u.practiceHistoryKnown = true;
      }
    }));
    requireCurrentTeamRequest(db);
  }
  for (let start = 0; start < users.length; start += 50) {
    const batch = users.slice(start, start + 50);
    const ids = batch.map((u) => u.id);
    const [profiles, memberships] = await Promise.all([
      db.from("profiles").select("id,language:data->>selectedLanguage").in("id", ids),
      db.from("team_members").select("user_id,role").in("user_id", ids).eq("status","active"),
    ]);
    requireCurrentTeamRequest(db);
    for (const u of batch) {
      if (!profiles.error) u.language = String(profiles.data?.find((p) => p.id === u.id)?.language ?? "");
      if (!memberships.error) {
        const roles = memberships.data?.filter((m) => m.user_id === u.id).map((m) => m.role) ?? [];
        const learner = roles.includes("learner"), admin = roles.includes("owner") || roles.includes("admin");
        u.membership = learner && admin ? "both" : learner ? "learner" : admin ? "admin" : "none";
      }
    }
  }
  return { users, total, truncated: total > DIRECTORY_MAX_PAGES * 50 };
}
