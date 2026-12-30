/** Never substitute a payment link with different trial/billing terms. */
export async function individualCheckoutUrl(response: Response): Promise<string> {
  if (!response.ok) {
    // 409 means the account already has a plan. The server's reason tells the buyer what to do.
    const reason =
      response.status === 409
        ? ((await response.json().catch(() => null)) as { error?: unknown } | null)?.error
        : null;
    throw new Error(
      typeof reason === "string" && reason
        ? reason
        : "We could not open checkout. Please try again. You have not been charged.",
    );
  }
  const { url } = (await response.json()) as { url?: unknown };
  if (typeof url !== "string" || !/^https:\/\/(checkout\.stripe\.com|buy\.stripe\.com)\//.test(url))
    throw new Error("Checkout is temporarily unavailable. Please try again.");
  return url;
}
