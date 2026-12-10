import { createHmac, timingSafeEqual } from "node:crypto";
import { TeamOperationError, type TeamDb } from "./team-server";
export async function reviewBridgeActor(request: Request, db: TeamDb, raw: string) {
  const secret = process.env.MARKETING_REVIEW_BRIDGE_SECRET;
  const timestamp = request.headers.get("x-review-timestamp") ?? "";
  const signature = request.headers.get("x-review-signature") ?? "";
  if (!secret || !/^\d{13}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp)) > 60000)
    throw new TeamOperationError("Review bridge authentication failed.", 403);
  const text = `${request.method}\n${new URL(request.url).pathname}\n${timestamp}\n${raw}`;
  const expected = createHmac("sha256", secret).update(text).digest("hex");
  if (
    !/^[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  )
    throw new TeamOperationError("Review bridge authentication failed.", 403);
  const owner = process.env.MARKETING_REVIEW_OWNER_ID;
  const r = await db
    .from("platform_admin_roles")
    .select("user_id")
    .eq("user_id", owner ?? "")
    .eq("role", "owner")
    .maybeSingle();
  if (r.error || !r.data)
    throw new TeamOperationError("Review bridge owner is not configured.", 503);
  return r.data.user_id as string;
}
