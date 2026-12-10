import { useRef, useState } from "react";
import { useOwnerResource } from "./use-owner-resource";
import { ownerButton, ownerField, ownerPanel } from "./owner-ui";
const SURVEY_LABELS: Record<string,string> = {easeRating:"Ease of use",usefulnessRating:"Usefulness",termsRating:"Depth of terms",learningMethodAvailable:"Preferred learning method available",medicalRole:"Medical role",expansion:"Area to expand"};
type ReviewDesk = {
  users: {
    id: string;
    email: string | null;
    name: string;
    minutes: number;
    confirmed: boolean;
    disabled: boolean;
  }[];
  feedback: {
    id: string;
    user_id: string;
    rating: number | null;
    message: string;
    survey: Record<string, unknown>;
    testimonial_text: string | null;
    testimonial_consent: boolean;
    published_at: string | null;
    reward_expires_at: string | null;
    invitation_id: string | null;
    created_at: string;
  }[];
  messages: {
    id: string;
    user_id: string;
    actor_id: string;
    subject: string;
    body: string;
    status: string;
    template_key: string;
    practice_minutes: number | null;
    created_at: string;
  }[];
  habit: { enabled: boolean; starts_at: string };
  emailReady: boolean;
  reviewTemplate: { subject: string; body: string };
  habitTemplate: { subject: string; body: string };
};
export function OwnerReviews() {
  const r = useOwnerResource<ReviewDesk>("/api/owner-reviews");
  const [selected, setSelected] = useState("");
  const [notice, setNotice] = useState("");
  const draft = useRef<string | null>(null);
  const act = async (value: unknown) => {
    setNotice("");
    try {
      const out = await r.run<{ notice: string }>(value);
      if (out) setNotice(out.notice);
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : "Action could not be confirmed. Refresh before retrying.",
      );
    }
  };
  if (!r.allowed) return null;
  const d = r.data;
  const user = d?.users.find((u) => u.id === selected);
  const latest = d?.messages.find(
    (m) => m.user_id === selected && m.template_key === "medical_review_v1",
  );
  return (
    <section className="grid gap-5" aria-label="Reviews and learning emails">
      <div className={ownerPanel}>
        <h2 className="text-2xl font-semibold">Reviews, survey responses & benefits</h2>
        <p>
          Shared with My AI Marketing. One current star rating per learner counts toward the public
          score, which stays hidden until 10 reviews.
        </p>
        <a
          className="underline"
          href="https://myaimarketing.worker-bee.app/?view=reviews"
          target="_blank"
          rel="noreferrer"
        >
          Open this workflow in My AI Marketing
        </a>
        <button className={ownerButton} onClick={r.refresh} disabled={r.loading}>
          Refresh
        </button>
        {r.error && <p role="alert">{r.error}</p>}
        {notice && <p role="status">{notice}</p>}
      </div>
      {d && (
        <>
          <div className={ownerPanel}>
            <h3 className="text-xl font-semibold">Standard medical review invitation</h3>
            <p>
              Uses recorded practice minutes from the last 30 days. Drafts and send attempts are
              tracked below.
            </p>
            <label>
              Choose learner
              <select
                className={ownerField}
                value={selected}
                onChange={(e) => {
                  setSelected(e.target.value);
                  draft.current = null;
                }}
              >
                <option value="">Select an account</option>
                {d.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email} · {u.minutes} minutes
                  </option>
                ))}
              </select>
            </label>
            <button
              className={ownerButton}
              disabled={r.busy || !user || user.minutes < 1 || !user.confirmed || user.disabled}
              onClick={() => {
                draft.current ??= crypto.randomUUID();
                void act({ action: "draft_invitation", userId: selected, id: draft.current });
              }}
            >
              Prepare review email
            </button>
            {latest ? (
              <div className="mt-4 grid gap-3">
                <h4 className="font-semibold">{latest.subject}</h4>
                <p>
                  To: {user?.email} · Status: {latest.status}
                </p>
                <pre className="whitespace-pre-wrap break-words font-sans text-sm">
                  {latest.body}
                </pre>
                <button
                  className={ownerButton}
                  disabled={r.busy || !d.emailReady || latest.status !== "draft" || !user?.email}
                  onClick={() =>
                    void act({
                      action: "send_invitation",
                      id: latest.id,
                      recipient: user?.email,
                      confirm: true,
                    })
                  }
                >
                  Send this review invitation
                </button>
                {!d.emailReady && <p>Email sender is not configured.</p>}
              </div>
            ) : (
              <details>
                <summary>View standard template</summary>
                <pre className="whitespace-pre-wrap font-sans text-sm">{d.reviewTemplate.body}</pre>
              </details>
            )}
          </div>
          <div className={ownerPanel}>
            <h3 className="text-xl font-semibold">New-signup habit email · day 1</h3>
            <p>
              Sent on the daily run once an account is at least 24 hours old. New accounts only,
              from {new Date(d.habit.starts_at).toLocaleDateString()}; confirmed email required.
              Opt-outs are excluded.
            </p>
            <p>Status: {d.habit.enabled ? "Enabled" : "Paused"}</p>
            <button
              className={ownerButton}
              disabled={r.busy}
              onClick={() => void act({ action: "habit_enabled", enabled: !d.habit.enabled })}
            >
              {d.habit.enabled ? "Pause habit email" : "Enable habit email"}
            </button>
            <details>
              <summary>View habit email</summary>
              <h4>{d.habitTemplate.subject}</h4>
              <pre className="whitespace-pre-wrap font-sans text-sm">{d.habitTemplate.body}</pre>
            </details>
          </div>
          <div className={ownerPanel}>
            <h3 className="text-xl font-semibold">Survey responses & testimonial gifts</h3>
            {!d.feedback.length && <p>No responses yet.</p>}
            {d.feedback.map((f) => {
              const person = d.users.find((u) => u.id === f.user_id);
              return (
                <article key={f.id} className="my-4 grid gap-2 rounded-xl border border-border p-4">
                  <h4 className="font-semibold">
                    {person?.name || person?.email || "Learner"} ·{" "}
                    {f.rating ? `${f.rating}/5 stars` : "Written feedback"}
                  </h4>
                  <p>
                    {person?.email} · {new Date(f.created_at).toLocaleString()}
                  </p>
                  <p>Invitation: {f.invitation_id ?? "Submitted in the app"}</p>
                  <pre className="whitespace-pre-wrap break-words font-sans text-sm">
                    {f.message}
                  </pre>
                  {f.survey &&
                    Object.entries(f.survey).map(([k, v]) => (
                      <p key={k}>
                        {SURVEY_LABELS[k] ?? k}
                        : {String(v ?? "—")}
                      </p>
                    ))}
                  <p>
                    Website review permission: {f.testimonial_consent ? "Granted" : "Not granted"}
                  </p>
                  {f.testimonial_text && (
                    <blockquote className="border-l-2 border-primary pl-3">
                      {f.testimonial_text}
                    </blockquote>
                  )}
                  <p>
                    Publication:{" "}
                    {f.published_at
                      ? new Date(f.published_at).toLocaleString()
                      : "Awaiting owner review"}
                  </p>
                  <p>
                    Free month:{" "}
                    {f.reward_expires_at
                      ? `Gifted; access ends ${new Date(f.reward_expires_at).toLocaleString()}`
                      : "Not yet issued"}
                  </p>
                  <button
                    className={ownerButton}
                    disabled={
                      r.busy || !f.testimonial_consent || !f.testimonial_text || !!f.published_at
                    }
                    onClick={() =>
                      void act({ action: "publish_and_gift", feedbackId: f.id, confirm: true })
                    }
                  >
                    Publish website review & gift one month
                  </button>
                  <p className="text-sm">
                    Public reviews disclose the gift. Approval does not depend on the star score.
                    One gift per account. Complimentary access does not change an existing paid
                    subscription’s billing.
                  </p>
                </article>
              );
            })}
          </div>
          <div className={ownerPanel}>
            <h3 className="text-xl font-semibold">Invitation & signup email history</h3>
            {d.messages.map((m) => (
              <article key={m.id} className="border-b border-border py-3">
                <p>
                  {d.users.find((u) => u.id === m.user_id)?.email ?? "Learner"} · {m.subject}
                </p>
                <p>
                  {new Date(m.created_at).toLocaleString()} · {m.status} · {m.template_key}
                </p>
                <p>
                  Response:{" "}
                  {d.feedback.some((f) => f.invitation_id === m.id)
                    ? "Received"
                    : m.template_key === "medical_review_v1"
                      ? "Awaiting response"
                      : "Not a review request"}
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
