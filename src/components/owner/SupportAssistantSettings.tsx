import { useState } from "react";
import { useOwnerResource } from "./use-owner-resource";
import { ownerButton, ownerField, OwnerMessage } from "./owner-ui";
import type { SupportPolicy } from "@/lib/support-assistant";

export function SupportAssistantSettings() {
  const resource = useOwnerResource<{ configured: boolean; policy?: SupportPolicy }>(
    "/api/owner-support?assistant=1",
  );
  if (!resource.allowed) return null;
  return (
    <details className="my-4 rounded-xl border border-border p-4">
      <summary className="cursor-pointer font-semibold">
        Support assistant: instructions and training
      </summary>
      <p className="my-3 text-sm">
        Review mode. Customers email support@languagethreshold.com. Open a request below to ask the
        assistant for an editable reply and next steps. You send replies; account changes require
        separate verification.
      </p>
      <OwnerMessage error={resource.error} />
      {resource.loading && <p role="status">Loading saved instructions…</p>}
      {resource.data?.configured === false && (
        <p>Connect the support inbox before saving instructions.</p>
      )}
      {resource.data?.policy && (
        <PolicyEditor initial={resource.data.policy} save={resource.run} busy={resource.busy} />
      )}
    </details>
  );
}

function PolicyEditor({
  initial,
  save,
  busy,
}: {
  initial: SupportPolicy;
  save: <T>(body: unknown) => Promise<T | undefined>;
  busy: boolean;
}) {
  const [policy, setPolicy] = useState(initial);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function persist() {
    setNotice("");
    setError("");
    try {
      const result = await save<{ policy: SupportPolicy }>({ action: "policy", policy });
      if (result)
        setNotice(
          "Instructions saved for future drafts. No customer messages or account changes were sent.",
        );
    } catch {
      setError("Instructions were not confirmed saved. Keep your edits and try again.");
    }
  }
  return (
    <fieldset disabled={busy} className="grid gap-3">
      <legend className="sr-only">Teach the support assistant</legend>
      <label>
        How to respond
        <textarea
          className={ownerField + " min-h-28"}
          maxLength={4000}
          value={policy.instructions}
          onChange={(e) => {
            setPolicy((p) => ({ ...p, instructions: e.target.value }));
            setNotice("");
          }}
        />
      </label>
      <label>
        Help guide and approved examples
        <textarea
          className={ownerField + " min-h-40"}
          maxLength={10000}
          value={policy.knowledge}
          onChange={(e) => {
            setPolicy((p) => ({ ...p, knowledge: e.target.value }));
            setNotice("");
          }}
        />
      </label>
      <p className="text-sm">
        Add accurate product guidance and examples of replies you approve. Do not include passwords,
        payment details or private customer histories. These notes guide future drafts; the
        assistant does not learn automatically from emails.
      </p>
      <label>
        Courtesy access offer, in days (0 disables offers)
        <input
          className={ownerField}
          type="number"
          min={0}
          max={31}
          value={policy.courtesyDays}
          onChange={(e) => {
            setPolicy((p) => ({ ...p, courtesyDays: Number(e.target.value) }));
            setNotice("");
          }}
        />
      </label>
      <p className="text-sm">
        At most one courtesy grant per customer, after checking eligibility. Access must not restart
        billing. Refunds, deletion and uncertain identity go to you for review.
      </p>
      <button
        type="button"
        className={ownerButton}
        onClick={() => void persist()}
        disabled={
          busy ||
          !Number.isInteger(policy.courtesyDays) ||
          policy.courtesyDays < 0 ||
          policy.courtesyDays > 31
        }
      >
        {busy ? "Saving…" : "Save assistant instructions"}
      </button>
      <OwnerMessage error={error} notice={notice} />
    </fieldset>
  );
}
