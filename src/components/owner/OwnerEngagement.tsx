import { useOwnerResource } from "./use-owner-resource";
import { ownerButton, ownerPanel } from "./owner-ui";
import { DIRECTORY_FILTER_LABELS, type DirectoryFilter, type EngagementFilter, type EngagementSummary } from "@/lib/owner-directory";

const groups: { title: string; metrics: { filter: EngagementFilter; action: string }[] }[] = [
  { title: "Activation and retention", metrics: [
    { filter: "never_signed_in", action: "Welcome and onboarding" },
    { filter: "signed_no_practice", action: "Help with the first lesson" },
    { filter: "no_practice", action: "All accounts without recorded practice" },
    { filter: "inactive30", action: "Re-engagement" },
    { filter: "active7", action: "Feedback and continued learning" },
    { filter: "active30", action: "Active learner follow-up" },
  ] },
  { title: "Account growth and email", metrics: [
    { filter: "new7", action: "Review recent registrations" },
    { filter: "new30", action: "Review monthly registrations" },
    { filter: "confirmed", action: "Review email status" },
    { filter: "unconfirmed", action: "Review onboarding needs" },
  ] },
  { title: "Audience and company membership", metrics: [
    {filter: "adult", action: "View adults"}, {filter: "junior", action: "View juniors"},
    {filter: "team_learner", action: "View learner seats"}, {filter: "team_admin", action: "View administrators"},
    {filter: "team_both", action: "View both roles"}, {filter: "no_team", action: "View individual prospects"},
  ] }, 
  { title: "Saved language", metrics: [
    {filter: "spanish", action: "View Spanish learners"}, {filter: "portuguese", action: "View Portuguese learners"},
    {filter: "japanese", action: "View Japanese learners"}, {filter: "no_language", action: "Review onboarding"},
  ] },
  { title: "Individual subscription records", metrics: [
    { filter: "subscription_active", action: "Review active status" },
    { filter: "trialing", action: "Review trials" },
    { filter: "no_subscription", action: "Review accounts without status" },
  ] },
];

export function OwnerEngagement({ onSelect }: { onSelect: (filter: DirectoryFilter) => void }) {
  const resource = useOwnerResource<EngagementSummary>("/api/owner-users?summary=1");
  if (!resource.allowed) return null;
  const data = resource.data;
  return (
    <section className={ownerPanel} aria-label="Account engagement and follow-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Account engagement and follow-up</h2>
        <button className={ownerButton} onClick={resource.refresh} disabled={resource.loading}>Refresh</button>
      </div>
      <p className="mt-2 text-sm">Select a count to open the matching accounts, then open an account to review usage and CRM actions. Practice reflects recorded activity; subscription status is not a verified payment.</p>
      {resource.loading && <p role="status">Loading engagement…</p>}
      {resource.error && <p role="alert">{resource.error}</p>}
      {data && (
        <div className="mt-4 grid gap-5">
          <p className="text-sm">{data.total} directory accounts{data.truncated ? " · Partial results (directory limit)" : ""}</p>
          {data.unknownHistory > 0 && <p role="status">{data.unknownHistory} accounts have unknown historical practice; excluded from no-practice cohorts.</p>}
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-2 font-semibold">{group.title}</h3>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.metrics.map(({ filter, action }) => (
                  <button key={filter} type="button" onClick={() => onSelect(filter)} className="rounded-xl border border-border p-3 text-left hover:border-gold focus-visible:ring-2 focus-visible:ring-gold">
                    <span className="block text-sm">{DIRECTORY_FILTER_LABELS[filter]}</span>
                    <strong className="block text-2xl text-gold-ink dark:text-gold">{data.counts[filter]}</strong>
                    <span className="block text-sm">{action} →</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
