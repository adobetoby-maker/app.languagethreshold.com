export type GateStatus =
  | "open" // call is allowed — no gate needed
  | "email-required" // 3rd call, need email before continuing
  | "paywall"; // post-beta, email captured, no subscription

/** Free starter practice never starts a paid AI action. Server checks remain authoritative. */
export function checkGate(isSubscribed: boolean): GateStatus {
  return isSubscribed ? "open" : "paywall";
}
