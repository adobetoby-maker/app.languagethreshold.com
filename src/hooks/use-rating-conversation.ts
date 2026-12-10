import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/state/auth-state";
import {
  RatingConversation,
  notifyRatingSessionCompleted,
  type RatingSessionKind,
} from "@/lib/app-rating";

export function useRatingConversation(kind: RatingSessionKind, scope: string) {
  const { user, isCurrentUser } = useAuth();
  const userId = user?.id ?? null;
  const session = useMemo(
    () => ({ progress: new RatingConversation(), active: false, scope, userId }),
    [scope, userId],
  );
  const [, revise] = useState(0);
  useEffect(() => {
    session.active = true;
    return () => {
      session.active = false;
    };
  }, [session]);
  const current = () => session.active && !!userId && isCurrentUser(userId);
  return {
    ready: current() && session.progress.ready,
    begin() {
      const attempt = session.progress.begin();
      revise((value) => value + 1);
      return (succeeded: boolean) => {
        if (!current()) return;
        session.progress.settle(attempt, succeeded);
        revise((value) => value + 1);
      };
    },
    finish() {
      if (!current() || !session.progress.finish()) return false;
      notifyRatingSessionCompleted(kind, userId);
      revise((value) => value + 1);
      return true;
    },
  };
}
