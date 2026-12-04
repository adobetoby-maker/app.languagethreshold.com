import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useApp, type Language, type NativeLanguage } from "@/state/app-state";
import { useAuth } from "@/state/auth-state";

type SavedRun = Pick<
  Database["public"]["Tables"]["saved_vocab_speak_runs"]["Row"],
  "id" | "name" | "word_keys"
>;
const columns = "id, name, word_keys";

export function SavedVocabRuns({
  target,
  native,
  selection,
  onLoad,
}: {
  target: Language;
  native: NativeLanguage;
  selection: string[];
  onLoad(keys: string[]): number;
}) {
  const { user, isCurrentUser } = useAuth();
  const owner = user?.id;
  const {
    state: { learningResetId },
  } = useApp();
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [picked, setPicked] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!owner) return;
    const request = new AbortController();
    void (async () => {
      const { data, error } = await supabase
        .from("saved_vocab_speak_runs")
        .select(columns)
        .eq("user_id", owner)
        .eq("target_language", target)
        .eq("native_language", native)
        .order("created_at", { ascending: false })
        .abortSignal(request.signal);
      if (request.signal.aborted || !isCurrentUser(owner)) return;
      setRuns(data ?? []);
      setLoading(false);
      if (error) setNotice("Saved runs couldn’t load. Try again.");
    })();
    return () => request.abort();
  }, [owner, target, native, isCurrentUser, reload]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = title.trim();
    if (!owner || !isCurrentUser(owner) || !name || !selection.length || saving) return;
    setSaving(true);
    setNotice("");
    const { data, error } = await supabase
      .from("saved_vocab_speak_runs")
      .insert({
        user_id: owner,
        name,
        target_language: target,
        native_language: native,
        word_keys: selection,
        learning_reset_id: learningResetId,
      })
      .select(columns)
      .single();
    if (!isCurrentUser(owner)) return;
    setSaving(false);
    if (error || !data) {
      setNotice("Run couldn’t be saved. Try again.");
      return;
    }
    setRuns((previous) => [data, ...previous]);
    setPicked(data.id);
    setNotice(`Saved “${name}” to your account.`);
    setTitle("");
    setOpen(false);
  }

  async function remove() {
    if (!owner || !isCurrentUser(owner) || !picked || saving) return;
    const id = picked;
    setSaving(true);
    setNotice("");
    const { error } = await supabase
      .from("saved_vocab_speak_runs")
      .delete()
      .eq("user_id", owner)
      .eq("id", id);
    if (!isCurrentUser(owner)) return;
    setSaving(false);
    if (error) {
      setNotice("Run couldn’t be removed. Try again.");
      return;
    }
    setRuns((previous) => previous.filter((run) => run.id !== id));
    setPicked("");
    setNotice("Removed the saved run.");
  }

  if (!owner)
    return <p className="text-sm text-muted-foreground">Sign in to save runs across devices.</p>;
  return (
    <section aria-label="Saved Speak runs" className="space-y-2 border-t border-border pt-3">
      {runs.length > 0 && (
        <label className="grid gap-1.5 text-sm font-semibold">
          Saved runs
          <select
            className="min-h-11 rounded-xl border border-border bg-background px-3"
            value={picked}
            disabled={saving}
            onChange={(event) => {
              const run = runs.find(({ id }) => id === event.target.value);
              setPicked(event.target.value);
              if (!run) return;
              const missing = onLoad(run.word_keys);
              setNotice(
                missing
                  ? `${missing} saved ${missing === 1 ? "word is" : "words are"} no longer in My Vocab.`
                  : "",
              );
            }}
          >
            <option value="">Choose a run</option>
            {runs.map(({ id, name }) => (
              <option value={id} key={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {open ? (
        <form onSubmit={(event) => void save(event)} className="space-y-2">
          <label className="grid gap-1.5 text-sm font-semibold">
            Run name
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              placeholder="Friday’s Spanish quiz"
              className="min-h-11 rounded-xl border border-border bg-background px-3"
            />
          </label>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || !title.trim() || !selection.length}
              className="min-h-11 font-semibold text-gold disabled:opacity-50"
            >
              Save to my account
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setOpen(false)}
              className="min-h-11 px-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            disabled={loading || saving || !selection.length || selection.length > 500}
            onClick={() => setOpen(true)}
            className="min-h-11 text-sm font-semibold text-gold disabled:opacity-50"
          >
            Save this run
          </button>
          {picked && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void remove()}
              className="min-h-11 text-sm text-muted-foreground"
            >
              Remove saved run
            </button>
          )}
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm">
          Loading saved runs…
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {!loading && notice === "Saved runs couldn’t load. Try again." && (
        <button
          type="button"
          className="min-h-11 text-sm text-gold"
          onClick={() => {
            setLoading(true);
            setNotice("");
            setReload((value) => value + 1);
          }}
        >
          Reload saved runs
        </button>
      )}
    </section>
  );
}
