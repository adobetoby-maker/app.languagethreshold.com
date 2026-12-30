import { developmentDemoAccess, scopedPaidAccess } from "@/lib/starter-subscription-access";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import { promoActive } from "@/lib/reddit-offer";
import { useAuth } from "@/state/auth-state";

export type SubscriptionStatus = "active" | "trialing" | "canceled" | "none";

type RoofingEntry = { moduleId: "foundation-roofing" | "roofing"; lesson: number };

interface SubscriptionContextValue {
  status: SubscriptionStatus;
  loading: boolean;
  /** The account this answer belongs to. Right after sign-in it still differs from the user. */
  resolvedUserId: string | null;
  /** True only when every lookup worked and found no plan. A failed lookup is not "no plan". */
  noPlanConfirmed: boolean;
  isActive: boolean;
  teamActive: boolean;
  roofingEntry: RoofingEntry | null;
  teamEntryReady: boolean;
  promoExpiresAt: string | null;
  demoMode: boolean;
  refresh: () => Promise<void>;
}

/** Anything else, such as past_due or paused, is a subscription that can still bill the customer. */
const NO_SUBSCRIPTION: readonly unknown[] = [
  undefined,
  null,
  "none",
  "canceled",
  "incomplete_expired",
];

const Ctx = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const actor = user?.id ?? null;
  const actorRef = useRef(actor);
  actorRef.current = actor;
  const loadSerial = useRef(0);
  const [resolvedActor, setResolvedActor] = useState<string | null>(null);
  const [status, setStatus] = useState<SubscriptionStatus>("none");
  const [appleAccess, setAppleAccess] = useState<{ userId: string; expiresAt: string } | null>(
    null,
  );
  const [teamActive, setTeamActive] = useState(false);
  const [noPlanConfirmed, setNoPlanConfirmed] = useState(false);
  const [teamEntry, setTeamEntry] = useState<{ userId: string; entry: RoofingEntry | null } | null>(
    null,
  );
  const teamEntryReady = actor === null || teamEntry?.userId === actor;
  const roofingEntry = teamEntry?.userId === actor ? teamEntry.entry : null;
  const [promoAccess, setPromoAccess] = useState<{
    userId: string;
    expiresAt: string | null;
  } | null>(null);
  const promoExpiresAt = promoAccess?.userId === user?.id ? (promoAccess?.expiresAt ?? null) : null;
  const [expiryTick, tick] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (userId: string | null) => {
    const serial = ++loadSerial.current;
    const current = () => loadSerial.current === serial && actorRef.current === userId;
    setLoading(true);
    setStatus("none");
    setNoPlanConfirmed(false);
    setTeamActive(false);
    setPromoAccess(null);
    setAppleAccess(null);
    if (!userId) {
      setStatus("none");
      setTeamActive(false);
      setPromoAccess(null);
      setResolvedActor(null);
      setTeamEntry(null);
      setLoading(false);
      return;
    }
    try {
      const [{ data, error }, session] = await Promise.all([
        supabase.from("profiles").select("data").eq("id", userId).single(),
        supabase.auth.getSession(),
      ]);
      if (!current() || session.data.session?.user.id !== userId) return;
      const s = (data?.data as Record<string, unknown>)?.subscription_status;
      setStatus(s === "active" || s === "trialing" || s === "canceled" ? s : "none");
      if (session.data.session?.access_token) {
        try {
          const headers = { Authorization: `Bearer ${session.data.session.access_token}` };
          const teamLookup = fetch("/api/team-entitlement?entry=roofing", {
            headers,
            signal: AbortSignal.timeout(6000),
          })
            .then(async (r) =>
              r.ok ? ((await r.json()) as { active?: boolean; roofingEntry?: RoofingEntry }) : null,
            )
            .catch(() => null)
            .then((team) => {
              if (current()) {
                const entry = team?.roofingEntry;
                setTeamEntry({
                  userId,
                  entry:
                    team?.active === true &&
                    entry &&
                    (entry.moduleId === "roofing" || entry.moduleId === "foundation-roofing") &&
                    Number.isInteger(entry.lesson) &&
                    entry.lesson >= 0 &&
                    entry.lesson <= (entry.moduleId === "foundation-roofing" ? 10 : 30)
                      ? entry
                      : null,
                });
              }
              return team;
            });
          const [apple, team, promo] = await Promise.all([
            supabase.rpc("my_v4_apple_plan" as never).maybeSingle(),
            teamLookup,
            fetch("/api/reddit-offer", { headers })
              .then(async (r) =>
                r.ok ? ((await r.json()) as { redemption?: { expires_at?: string } | null }) : null,
              )
              .catch(() => null),
          ]);
          if (!current()) return;
          const currentApple = apple.data as { expires_at: string } | null;
          if (currentApple) setAppleAccess({ userId, expiresAt: currentApple.expires_at });
          setTeamActive(team?.active === true);
          // PGRST116 means the account has no profile row yet, which is a real "no plan".
          setNoPlanConfirmed(
            (!error || error.code === "PGRST116") &&
              NO_SUBSCRIPTION.includes(s) &&
              !apple.error &&
              !currentApple &&
              team?.active === false,
          );
          setPromoAccess({ userId, expiresAt: promo?.redemption?.expires_at ?? null });
        } catch {
          if (!current()) return;
          setTeamActive(false);
          setPromoAccess(null);
        }
      } else {
        setTeamActive(false);
        setPromoAccess(null);
      }
    } catch {
      if (!current()) return;
      setStatus("none");
      setTeamActive(false);
      setPromoAccess(null);
    } finally {
      if (current()) {
        setTeamEntry((entry) => (entry?.userId === userId ? entry : { userId, entry: null }));
        setResolvedActor(userId);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    setLoading(true);
    load(user?.id ?? null);
  }, [user?.id, authLoading, load]);

  const refresh = useCallback(async () => {
    if (user?.id) await load(user.id);
  }, [user?.id, load]);

  useEffect(() => {
    const upcoming = [promoExpiresAt, appleAccess?.expiresAt]
      .filter((v): v is string => !!v && promoActive(v))
      .map(Date.parse);
    if (!upcoming.length) return;
    const timer = setTimeout(
      () => tick((n) => n + 1),
      Math.min(2_147_483_647, Math.max(0, Math.min(...upcoming) - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [promoExpiresAt, appleAccess, expiryTick]);
  // Public builds require real paid access; the local demo is only a development tool.
  const demoMode = developmentDemoAccess(import.meta.env.DEV, import.meta.env.VITE_DEMO_MODE);
  const isActive =
    demoMode ||
    scopedPaidAccess({
      actor,
      resolvedActor,
      authLoading,
      loading,
      active:
        (appleAccess?.userId === user?.id && promoActive(appleAccess?.expiresAt)) ||
        teamActive ||
        promoActive(promoExpiresAt) ||
        status === "active" ||
        status === "trialing",
    });

  const value = useMemo<SubscriptionContextValue>(
    () => ({
      status,
      loading,
      resolvedUserId: resolvedActor,
      noPlanConfirmed,
      isActive,
      teamActive,
      roofingEntry,
      teamEntryReady,
      promoExpiresAt,
      demoMode,
      refresh,
    }),
    [
      status,
      loading,
      resolvedActor,
      noPlanConfirmed,
      isActive,
      teamActive,
      roofingEntry,
      teamEntryReady,
      promoExpiresAt,
      demoMode,
      refresh,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const fallback: SubscriptionContextValue = {
  status: "none",
  loading: false,
  resolvedUserId: null,
  noPlanConfirmed: false,
  isActive: false,
  teamActive: false,
  roofingEntry: null,
  teamEntryReady: true,
  promoExpiresAt: null,
  demoMode: true,
  refresh: async () => {},
};

// eslint-disable-next-line react-refresh/only-export-components
export function useSubscription() {
  return useContext(Ctx) ?? fallback;
}
