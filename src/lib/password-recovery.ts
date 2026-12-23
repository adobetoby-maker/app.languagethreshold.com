import type { SupabaseClient } from "@supabase/supabase-js";

/** Email scanners can GET the page without spending the one-use recovery token.
 * Keep it in memory only; never send the fragment to a server or analytics. */
export function takeRecoveryToken(
  location: Pick<Location, "hash" | "pathname" | "search">,
  history: Pick<History, "replaceState">,
): string | null {
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has("recovery_token")) return null;
  const token = params.get("recovery_token") ?? "";
  history.replaceState(null, "", location.pathname + location.search);
  return /^[a-f0-9]{32,128}$/i.test(token) ? token : null;
}

/** Called only by the learner's Continue button, never on page load. */
export async function confirmPasswordRecovery(
  client: Pick<SupabaseClient, "auth">,
  token: string,
): Promise<boolean> {
  const { data, error } = await client.auth.verifyOtp({ token_hash: token, type: "recovery" });
  return !error && !!data.session && !!data.user;
}
