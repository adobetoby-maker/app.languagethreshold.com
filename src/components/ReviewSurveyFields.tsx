import type { ReviewSurvey } from "@/lib/review-workflow";
export function ReviewSurveyFields({
  value,
  onChange,
  consent,
  onConsent,
  disabled = false,
}: {
  value: ReviewSurvey;
  onChange(value: ReviewSurvey): void;
  consent: boolean;
  onConsent(value: boolean): void;
  disabled?: boolean;
}) {
  const update = (key: keyof ReviewSurvey, next: unknown) =>
    onChange({ ...value, [key]: next || undefined });
  return (
    <div className="grid gap-4">
      <fieldset disabled={disabled} className="grid gap-3 rounded-xl border border-border p-4">
        <legend className="px-2 font-semibold">Your learning needs (optional)</legend>
        <label className="grid gap-1">
          Medical role or specialty
          <input
            maxLength={120}
            value={value.medicalRole ?? ""}
            onChange={(e) => update("medicalRole", e.target.value)}
            className="rounded-lg border border-border bg-background p-3"
          />
        </label>
        <label className="grid gap-1">
          Depth of terms you need
          <select
            value={value.termsRating ?? ""}
            onChange={(e) => update("termsRating", Number(e.target.value))}
            className="rounded-lg border border-border bg-background p-3"
          >
            <option value="">Choose a rating</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} —{" "}
                {n === 1
                  ? "Not enough depth"
                  : n === 5
                    ? "Meets my needs very well"
                    : `${n} out of 5`}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          Is your preferred learning method available?
          <select
            value={value.learningMethodAvailable ?? ""}
            onChange={(e) => update("learningMethodAvailable", e.target.value)}
            className="rounded-lg border border-border bg-background p-3"
          >
            <option value="">Choose an answer</option>
            <option value="yes">Yes</option>
            <option value="partly">Partly</option>
            <option value="no">No</option>
          </select>
        </label>
        <label className="grid gap-1">
          What area would you like expanded?
          <textarea
            rows={3}
            maxLength={500}
            value={value.expansion ?? ""}
            onChange={(e) => update("expansion", e.target.value)}
            className="rounded-lg border border-border bg-background p-3"
          />
        </label>
      </fieldset>
      <fieldset
        disabled={disabled}
        className="grid gap-3 rounded-xl border-2 border-primary/40 p-4"
      >
        <legend className="px-2 font-semibold">
          A review for our website (separate and optional)
        </legend>
        <p className="text-sm">
          Would you write a review we can post on our website? If we use your review, we’ll gift you
          one free month of access. Any honest opinion is welcome, regardless of your star rating.
          Private feedback above is not a public testimonial.
        </p>
        <label className="flex gap-3">
          <input type="checkbox" checked={consent} onChange={(e) => onConsent(e.target.checked)} />
          <span>
            You may publish the review I write in this box. I understand the free-month gift will be
            disclosed with it.
          </span>
        </label>
        {consent && (
          <label className="grid gap-1">
            Your website review
            <textarea
              required
              minLength={20}
              maxLength={1000}
              rows={4}
              value={value.testimonial ?? ""}
              onChange={(e) => update("testimonial", e.target.value)}
              className="rounded-lg border border-border bg-background p-3"
            />
          </label>
        )}
      </fieldset>
    </div>
  );
}
