import { createFileRoute } from "@tanstack/react-router";
import { ownerServiceFetch } from "@/lib/owner-service-fetch";
import {
  teamAdminClient,
  authenticatedTeamUser,
  requirePlatformOwner,
  requireCurrentTeamRequest,
  json,
  scopedTeamError,
  TeamOperationError,
} from "@/lib/team-server";
import { loadDirectoryUsers } from "@/lib/owner-directory-server";
import type { AcquisitionReport } from "@/lib/download-leads";
export async function ownerDownloadLeads(request: Request) {
  try {
    const db = teamAdminClient(ownerServiceFetch(request.signal), request);
    const actor = await authenticatedTeamUser(request, db);
    await requirePlatformOwner(db, actor);
    const params = new URL(request.url).searchParams;
    const days = [7, 30, 90].includes(Number(params.get("days"))) ? Number(params.get("days")) : 30;
    const since = new Date(Date.now() - days * 86_400_000).toISOString();
    if (params.get("part") === "acquisition") {
      const [leads, directory] = await Promise.all([
        db.from("free_download_leads").select("site,email,created_at,utm_source,utm_campaign,referrer_host", { count: "exact" })
          .eq("is_test", false).gte("created_at", since).order("created_at", { ascending: true }).order("event_id").limit(1000),
        loadDirectoryUsers(db, "", false),
      ]);
      if (leads.error) throw new TeamOperationError("Acquisition reporting is unavailable.", 503);
      requireCurrentTeamRequest(db);
      const accounts = new Map(directory.users.map(u => [u.email?.trim().toLowerCase(), u]));
      const seen = new Set<string>();
      const rows = new Map<string, AcquisitionReport["rows"][number]>();
      for (const lead of leads.data ?? []) {
        const email = String(lead.email).trim().toLowerCase();
        if (!email || seen.has(email)) continue;
        seen.add(email);
        const source = lead.utm_source || lead.referrer_host || "Untagged / unknown";
        const campaign = lead.utm_campaign || "No campaign tag";
        const key = JSON.stringify([lead.site, source, campaign]);
        const row = rows.get(key) ?? { site: lead.site, source, campaign, leads: 0, registrations: 0, contacts: [] };
        const account = accounts.get(email);
        const registeredAt = account && Date.parse(account.createdAt) >= Date.parse(lead.created_at) ? account.createdAt : null;
        row.leads++;
        if (registeredAt) row.registrations++;
        row.contacts.push({ email, requestedAt: lead.created_at, registeredAt });
        rows.set(key, row);
      }
      return json({ rows: [...rows.values()].sort((a,b) => b.registrations-a.registrations || b.leads-a.leads), truncated: directory.truncated || (leads.count ?? 1001) > (leads.data?.length ?? 0) } satisfies AcquisitionReport);
    }
    const { data, error } = await db.rpc("owner_download_lead_report", {
      p_since: since,
      p_include_tests: params.get("tests") === "1",
    });
    if (error)
      throw new TeamOperationError(
        "Download lead reporting is unavailable. Please refresh shortly.",
        503,
      );
    requireCurrentTeamRequest(db);
    return json(data);
  } catch (error) {
    return scopedTeamError(error);
  }
}
export const Route = createFileRoute("/api/owner-download-leads")({
  server: { handlers: { GET: ({ request }) => ownerDownloadLeads(request) } },
});
