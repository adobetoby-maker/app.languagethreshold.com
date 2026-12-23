import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AuthProvider, useAuth } from "@/state/auth-state";
import { supabase } from "@/integrations/supabase/client";
import { passwordInputError, setOwnAccountPassword } from "@/lib/account-password";
import { confirmPasswordRecovery, takeRecoveryToken } from "@/lib/password-recovery";

export const Route = createFileRoute("/account_/password")({
  component: () => (
    <AuthProvider>
      <PasswordPage />
    </AuthProvider>
  ),
  head: () => ({
    meta: [
      { title: "Create your password — Language Threshold" },
      { name: "robots", content: "noindex,nofollow" },
      { name: "referrer", content: "no-referrer" },
    ],
  }),
});

function PasswordPage() {
  const { user, loading, isCurrentUser, resetPassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [requested, setRequested] = useState(false);
  const [linkReady, setLinkReady] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState<string | null>(null);
  useEffect(() => {
    const token = takeRecoveryToken(window.location, window.history);
    if (token) setRecoveryToken(token);
    setLinkReady(true);
  }, []);
  async function continueRecovery() {
    if (!recoveryToken || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (await confirmPasswordRecovery(supabase, recoveryToken)) setRecoveryToken(null);
      else
        setError("This reset link has already been used or has expired. Request a new link below.");
    } catch {
      setError("We could not check the link. Please try Continue again.");
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!user || busy) return;
    const invalid = passwordInputError(password, confirmation);
    if (invalid) {
      setError(invalid);
      return;
    }
    const actor = user.id;
    setBusy(true);
    setError(null);
    const nextError = await setOwnAccountPassword(
      supabase,
      actor,
      isCurrentUser,
      password,
      confirmation,
    );
    setPassword("");
    setConfirmation("");
    setBusy(false);
    if (!isCurrentUser(actor)) return;
    setError(nextError);
    setDone(!nextError);
  }
  async function requestLink(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await resetPassword(email.trim());
      if (result.error) setError("We could not send a password link. Please try again later.");
      else setRequested(true);
    } catch {
      setError("We could not send a password link. Please try again later.");
    } finally {
      setBusy(false);
    }
  }
  const input = "w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground";
  return (
    <main className="min-h-screen bg-background px-4 py-12 text-foreground">
      <section
        className="mx-auto max-w-md space-y-5 rounded-2xl border border-border bg-card p-6"
        aria-label="Password setup"
      >
        <h1 className="font-display text-2xl">Create your password</h1>
        {loading || !linkReady ? (
          <p role="status">Checking your secure link…</p>
        ) : recoveryToken ? (
          <>
            <p>
              Continue to choose your new password. Opening this page does not use up your reset
              link.
            </p>
            <button
              type="button"
              onClick={continueRecovery}
              disabled={busy}
              className="min-h-11 w-full rounded-lg bg-gold px-4 py-3 text-midnight disabled:opacity-50"
            >
              {busy ? "Checking…" : "Continue to reset password"}
            </button>
            {error && (
              <button
                type="button"
                onClick={() => {
                  setRecoveryToken(null);
                  setError(null);
                }}
                className="min-h-11 underline"
              >
                Request a new reset link
              </button>
            )}
          </>
        ) : done ? (
          <>
            <p role="status">
              Your password has been saved. You can now sign in with your email and password.
            </p>
            <Link to="/" className="inline-block rounded-lg bg-gold px-4 py-3 text-midnight">
              Open Language Threshold
            </Link>
          </>
        ) : user ? (
          <form onSubmit={save} className="space-y-4">
            <p className="break-all text-sm text-muted-foreground">For {user.email}</p>
            <label className="block space-y-2">
              <span>New password</span>
              <input
                className={input}
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                disabled={busy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <label className="block space-y-2">
              <span>Confirm password</span>
              <input
                className={input}
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={128}
                required
                disabled={busy}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
              />
            </label>
            <p className="text-sm text-muted-foreground">
              Use 12–128 characters. Keep your password private.
            </p>
            <button
              type="submit"
              className="min-h-11 w-full rounded-lg bg-gold px-4 py-3 text-midnight disabled:opacity-50"
              disabled={busy}
            >
              {busy ? "Saving…" : "Save password"}
            </button>
          </form>
        ) : (
          <>
            <p>
              Request a password reset email below. New links are valid for 24 hours and can be used
              once. If you request another, use the newest email.
            </p>
            {requested ? (
              <p role="status">
                If that email has an account, a new link will arrive shortly. Check spam too.
              </p>
            ) : (
              <form onSubmit={requestLink} className="space-y-4">
                <label className="block space-y-2">
                  <span>Email</span>
                  <input
                    className={input}
                    type="email"
                    autoComplete="email"
                    required
                    disabled={busy}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  className="min-h-11 rounded-lg bg-gold px-4 py-3 text-midnight disabled:opacity-50"
                  disabled={busy}
                >
                  {busy ? "Sending…" : "Send new password link"}
                </button>
              </form>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
