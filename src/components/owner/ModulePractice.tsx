import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ownerDate, ownerNumber } from "@/lib/owner-format";
import type { AppAnalytics } from "@/lib/owner-analytics";
import { useOwnerResource } from "./use-owner-resource";
import { OwnerMessage, ownerButton } from "./owner-ui";

type Learner = {
  id: string;
  name: string | null;
  email: string | null;
  junior: boolean;
  seconds: number;
  lastPractice: string;
};

function practiceTime(seconds: number) {
  if (seconds < 60) return `${ownerNumber(seconds)} sec`;
  return `${ownerNumber(Math.round(seconds / 60))} min`;
}

function Learners({ module, since }: { module: string; since: string }) {
  const query = new URLSearchParams({ part: "learners", module, since });
  const roster = useOwnerResource<Learner[]>(`/api/owner-analytics?${query}`);
  return (
    <div className="border-t border-border px-3 py-2 text-sm">
      {roster.loading && <p role="status">Loading learners…</p>}
      {roster.error && (
        <>
          <OwnerMessage error={roster.error} />
          <button type="button" className={ownerButton} onClick={roster.refresh}>
            Try again
          </button>
        </>
      )}
      {roster.data?.length === 0 && <p>No recorded learners in this period.</p>}
      {roster.data && roster.data.length > 0 && (
        <ul aria-label={`Learners who practiced ${module}`} className="divide-y divide-border">
          {roster.data.map((person) => (
            <li key={person.id} className="py-2">
              <strong className="break-words">
                {person.name ||
                  person.email ||
                  `${person.junior ? "Junior learner" : "Learner"} · ${person.id.slice(0, 8)}`}
              </strong>
              {person.name && person.email && (
                <span className="block break-all">{person.email}</span>
              )}
              <span className="block text-muted-foreground">
                {practiceTime(person.seconds)} · Last practiced {ownerDate(person.lastPractice)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ModulePractice({
  modules,
  since,
}: {
  modules: AppAnalytics["modules"];
  since: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (!modules.length)
    return <p className="text-sm text-muted-foreground">No recorded practice in this period.</p>;
  return (
    <ul className="grid items-start gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {modules.map((module) => {
        const expanded = open === module.module_id;
        return (
          <li
            key={module.module_id}
            className="min-w-0 overflow-hidden rounded-xl border border-border"
          >
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : module.module_id)}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 p-3 text-left hover:bg-muted focus-visible:outline-offset-[-3px]"
            >
              <span>
                <strong className="break-words">{module.module_id}</strong>
                <span className="block text-sm text-muted-foreground">
                  {practiceTime(module.active_seconds)} · {ownerNumber(module.active_users)}{" "}
                  {Number(module.active_users) === 1 ? "learner" : "learners"}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                size={18}
                className={expanded ? "shrink-0 rotate-180" : "shrink-0"}
              />
            </button>
            {expanded && <Learners module={module.module_id} since={since} />}
          </li>
        );
      })}
    </ul>
  );
}
