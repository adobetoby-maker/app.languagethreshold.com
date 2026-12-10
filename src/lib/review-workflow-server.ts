import type { z } from "zod";
import { ownerReviewAction, medicalReviewInvitation, HABIT_EMAIL } from "./review-workflow";
import { loadDirectoryUsers } from "./owner-directory-server";
import { customerEmailReady, manageCustomer } from "./customer-communications-server";
import { requireCurrentTeamRequest, TeamOperationError, type TeamDb } from "./team-server";

export async function loadReviews(db: TeamDb) {
  const [directory, feedback, messages, campaign] = await Promise.all([
    loadDirectoryUsers(db, ""),
    db
      .from("product_feedback")
      .select(
        "id,user_id,category,message,rating,survey,testimonial_text,testimonial_consent,published_at,reward_expires_at,invitation_id,created_at",
      )
      .order("created_at", { ascending: false })
      .limit(50),
    db
      .from("customer_email_messages")
      .select("id,user_id,actor_id,subject,body,status,template_key,practice_minutes,created_at")
      .in("template_key", ["medical_review_v1", "habit_day1_v1"])
      .order("created_at", { ascending: false })
      .limit(50),
    db
      .from("learning_email_campaigns")
      .select("enabled,starts_at")
      .eq("id", "habit_day1_v1")
      .single(),
  ]);
  for (const result of [feedback, messages, campaign]) if (result.error) throw result.error;
  requireCurrentTeamRequest(db);
  return {
    users: directory.users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.displayName,
      minutes: Math.floor(u.activeSeconds30d / 60),
      confirmed: u.confirmed,
      disabled: !!u.bannedUntil && Date.parse(u.bannedUntil) > Date.now(),
    })),
    truncated: directory.truncated,
    feedback: feedback.data ?? [],
    messages: messages.data ?? [],
    habit: campaign.data,
    emailReady: customerEmailReady(),
    habitTemplate: HABIT_EMAIL,
    reviewTemplate: medicalReviewInvitation(30, "00000000-0000-4000-8000-000000000001"),
  };
}
export async function manageReviews(
  db: TeamDb,
  actor: string,
  action: z.infer<typeof ownerReviewAction>,
  signal: AbortSignal,
) {
  if (action.action === "habit_enabled") {
    const r = await db
      .from("learning_email_campaigns")
      .update({ enabled: action.enabled })
      .eq("id", "habit_day1_v1");
    if (r.error) throw r.error;
    return {
      notice: action.enabled
        ? "New-signup habit email enabled, 24 hours after registration."
        : "Habit email paused.",
    };
  }
  if (action.action === "publish_and_gift") {
    const r = await db.rpc("publish_review_and_gift_month", {
      p_feedback: action.feedbackId,
      p_actor: actor,
    });
    if (r.error) throw r.error;
    return {
      notice: `Review approved for publication. Free-month access ends ${r.data}. Repeating approval does not add more time.`,
    };
  }
  if (action.action === "send_invitation") {
    const m = await db
      .from("customer_email_messages")
      .select("template_key")
      .eq("id", action.id)
      .single();
    if (m.error || m.data?.template_key !== "medical_review_v1")
      throw new TeamOperationError("Review invitation unavailable.");
    return manageCustomer(
      db,
      actor,
      { action: "send", id: action.id, recipient: action.recipient, permissionConfirmed: true },
      signal,
    );
  }
  const [account, usage] = await Promise.all([
    db.auth.admin.getUserById(action.userId),
    db.rpc("platform_user_usage", { p_user: action.userId }),
  ]);
  if (account.error || !account.data.user?.email_confirmed_at || !account.data.user.email)
    throw new TeamOperationError("A confirmed learner account is required.");
  if (usage.error) throw usage.error;
  const rows = usage.data as { active_seconds: number }[] | null;
  const minutes = Math.floor(
    (rows ?? []).reduce((sum, row) => sum + Number(row.active_seconds || 0), 0) / 60,
  );
  if (minutes < 1)
    throw new TeamOperationError("This account has no recorded practice minutes yet.");
  const template = medicalReviewInvitation(minutes, action.id);
  const r = await db.from("customer_email_messages").upsert(
    {
      id: action.id,
      user_id: action.userId,
      actor_id: actor,
      ...template,
      template_key: "medical_review_v1",
      practice_minutes: minutes,
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (r.error) throw r.error;
  return { notice: "Review invitation prepared. Preview it before sending.", id: action.id };
}
