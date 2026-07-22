import type { TextareaHTMLAttributes } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hint?: string;
};

export function Textarea({ label, hint, id, className = "", ...props }: Props) {
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, "-");
  return (
    <label className="flex w-full flex-col gap-2" htmlFor={fieldId}>
      <span className="text-sm font-medium text-[var(--ink)]">{label}</span>
      <textarea
        id={fieldId}
        className={`min-h-36 w-full resize-y rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-base text-[var(--ink)] shadow-sm placeholder:text-[var(--ink-faint)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${className}`}
        {...props}
      />
      {hint ? (
        <span className="text-sm text-[var(--ink-muted)]">{hint}</span>
      ) : null}
    </label>
  );
}
