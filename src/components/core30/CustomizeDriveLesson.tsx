import { useState } from "react";
import { driveLessonWords, type DriveLesson } from "@/lib/drive-lesson-run";

export function CustomizeDriveLesson({
  lesson,
  included,
  onApply,
  onCancel,
}: {
  lesson: DriveLesson;
  included?: ReadonlySet<string>;
  onApply(keys: ReadonlySet<string>): void;
  onCancel(): void;
}) {
  const words = driveLessonWords(lesson);
  const [selected, setSelected] = useState(() => new Set(included ?? words.map(({ key }) => key)));

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Customize this lesson</h2>
        <p className="text-sm text-muted-foreground">{lesson.title}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4">
        <button
          type="button"
          className="min-h-11 text-sm font-semibold text-gold disabled:opacity-45"
          onClick={() => setSelected(new Set(words.map(({ key }) => key)))}
          disabled={selected.size === words.length}
        >
          Select all
        </button>
        <button
          type="button"
          className="min-h-11 text-sm font-semibold text-gold disabled:opacity-45"
          onClick={() => setSelected(new Set())}
          disabled={!selected.size}
        >
          Deselect all
        </button>
      </div>
      <ul
        aria-label="Words and phrases in this lesson"
        className="max-h-[40dvh] overflow-y-auto rounded-xl border border-border"
      >
        {words.map(({ key, word }) => (
          <li key={key} className="border-b border-border last:border-b-0">
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2">
              <input
                type="checkbox"
                checked={selected.has(key)}
                className="size-4 shrink-0 accent-gold"
                onChange={(event) => {
                  const checked = event.target.checked;
                  setSelected((current) => {
                    const next = new Set(current);
                    if (checked) next.add(key);
                    else next.delete(key);
                    return next;
                  });
                }}
              />
              <span className="min-w-0 break-words">
                <span className="block font-semibold">{word.es}</span>
                <span className="block text-sm text-muted-foreground">{word.en}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {selected.size} of {words.length} selected
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          className="min-h-12 rounded-xl bg-gold px-5 font-semibold text-midnight disabled:opacity-50"
          disabled={!selected.size}
          onClick={() => onApply(selected)}
        >
          Apply selection
        </button>
        <button type="button" onClick={onCancel} className="min-h-12 rounded-xl border px-4">
          Cancel
        </button>
      </div>
    </div>
  );
}
