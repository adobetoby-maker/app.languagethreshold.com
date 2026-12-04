import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import {
  driveLessonWords,
  type DriveLesson,
  type DriveLessonSelection,
} from "@/lib/drive-lesson-run";

type Drag = { key: string; id: number; x: number; y: number };

export function CustomizeDriveLesson({
  lesson,
  selection,
  onApply,
  onCancel,
}: {
  lesson: DriveLesson;
  selection?: DriveLessonSelection;
  onApply(selection: DriveLessonSelection): void;
  onCancel(): void;
}) {
  const words = driveLessonWords(lesson);
  const byKey = new Map(words.map(({ key, word }) => [key, word]));
  const [rows, setRows] = useState<DriveLessonSelection>(
    () => selection ?? words.map(({ key }) => ({ key, included: true })),
  );
  const [dragged, setDragged] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef<Drag | null>(null);
  const frame = useRef<number | null>(null);
  const count = rows.filter(({ included }) => included).length;

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  function move(key: string, target: number) {
    setRows((previous) => {
      const from = previous.findIndex((row) => row.key === key);
      if (from < 0 || target < 0 || target >= previous.length || from === target) return previous;
      const next = [...previous];
      const [row] = next.splice(from, 1);
      next.splice(target, 0, row);
      return next;
    });
  }

  function reorderAtPointer() {
    const pointer = drag.current;
    const container = list.current;
    if (!pointer || !container) return;
    const bounds = container.getBoundingClientRect();
    const y = Math.min(bounds.bottom - 2, Math.max(bounds.top + 2, pointer.y));
    if (y < bounds.top + 25) container.scrollTop -= 8;
    else if (y > bounds.bottom - 25) container.scrollTop += 8;
    const hit = document
      .elementFromPoint(pointer.x, y)
      ?.closest<HTMLElement>("[data-word-position]");
    if (hit && container.contains(hit) && hit.dataset.wordKey !== pointer.key) {
      move(pointer.key, Number(hit.dataset.wordPosition));
    }
    frame.current = requestAnimationFrame(reorderAtPointer);
  }

  function stopDragging() {
    drag.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    setDragged(null);
  }

  function setAll(included: boolean) {
    setRows((previous) => previous.map((row) => ({ ...row, included })));
  }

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
          onClick={() => setAll(true)}
          disabled={count === rows.length}
        >
          Select all
        </button>
        <button
          type="button"
          className="min-h-11 text-sm font-semibold text-gold disabled:opacity-45"
          onClick={() => setAll(false)}
          disabled={!count}
        >
          Deselect all
        </button>
      </div>
      <p id="speak-reorder-instructions" className="text-sm text-muted-foreground">
        Drag the handles to reorder.
        <span className="sr-only"> Use the Up and Down arrow keys to move a focused handle.</span>
      </p>
      <ul
        ref={list}
        aria-label="Words and phrases in this lesson"
        className="max-h-[35dvh] overflow-y-auto rounded-xl border border-border"
      >
        {rows.map(({ key, included }, index) => {
          const word = byKey.get(key);
          if (!word) return null;
          return (
            <li
              key={key}
              data-word-key={key}
              data-word-position={index}
              data-dragged={dragged === key}
              className="flex items-center border-b border-border last:border-b-0 data-[dragged=true]:bg-gold/10"
            >
              <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 px-3 py-2">
                <input
                  type="checkbox"
                  checked={included}
                  className="size-4 shrink-0 accent-gold"
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setRows((previous) =>
                      previous.map((row) =>
                        row.key === key ? { ...row, included: checked } : row,
                      ),
                    );
                  }}
                />
                <span className="min-w-0 break-words">
                  <span className="block font-semibold">{word.es}</span>
                  <span className="block text-sm text-muted-foreground">{word.en}</span>
                </span>
              </label>
              <button
                type="button"
                aria-label={`Reorder ${word.es}`}
                aria-describedby="speak-reorder-instructions"
                aria-keyshortcuts="ArrowUp ArrowDown"
                className="grid size-11 shrink-0 cursor-grab touch-none select-none place-items-center rounded-lg text-muted-foreground active:cursor-grabbing focus-visible:outline focus-visible:outline-ring"
                onPointerDown={(event) => {
                  if (!event.isPrimary || event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  drag.current = { key, id: event.pointerId, x: event.clientX, y: event.clientY };
                  setDragged(key);
                  frame.current = requestAnimationFrame(reorderAtPointer);
                }}
                onPointerMove={(event) => {
                  const pointer = drag.current;
                  if (pointer?.id !== event.pointerId) return;
                  pointer.x = event.clientX;
                  pointer.y = event.clientY;
                }}
                onLostPointerCapture={stopDragging}
                onKeyDown={(event) => {
                  const offset = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
                  if (!offset) return;
                  event.preventDefault();
                  const destination = index + offset;
                  if (destination < 0 || destination >= rows.length) return;
                  const handle = event.currentTarget;
                  move(key, destination);
                  setAnnouncement(`${word.es}, position ${destination + 1} of ${rows.length}.`);
                  requestAnimationFrame(() => handle.focus());
                }}
              >
                <GripVertical size={18} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="sr-only" role="status">
        {announcement}
      </p>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {count} of {rows.length} selected
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          className="min-h-12 rounded-xl bg-gold px-5 font-semibold text-midnight disabled:opacity-50"
          disabled={!count}
          onClick={() => onApply(rows)}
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
