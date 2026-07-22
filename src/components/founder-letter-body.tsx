import { FOUNDER_LETTER } from "@/lib/founder-letter";

type Props = {
  className?: string;
};

export function FounderLetterBody({ className = "" }: Props) {
  return (
    <article className={`space-y-5 text-[var(--ink)] ${className}`}>
      <h1 className="font-[family-name:var(--font-display)] text-3xl leading-tight sm:text-4xl">
        {FOUNDER_LETTER.title}
      </h1>
      <div className="space-y-4 text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
        {FOUNDER_LETTER.paragraphs.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
      <p className="font-[family-name:var(--font-display)] text-xl leading-snug text-[var(--ink)] sm:text-2xl">
        {FOUNDER_LETTER.closingLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
      <footer className="pt-2 text-[var(--ink)]">
        <p className="font-medium">— {FOUNDER_LETTER.signature}</p>
        <p className="text-sm text-[var(--ink-muted)]">{FOUNDER_LETTER.role}</p>
      </footer>
    </article>
  );
}
