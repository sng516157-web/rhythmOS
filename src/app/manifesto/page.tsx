import Link from "next/link";
import { FounderLetterBody } from "@/components/founder-letter-body";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Manifesto · RhythmOS",
  description: "A letter from the founder of RhythmOS.",
};

export default function ManifestoPage() {
  return (
    <div className="relative min-h-dvh">
      <div className="staff-motif pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh max-w-3xl flex-col px-4 pb-16 sm:px-6">
        <header className="flex items-center justify-between gap-3 py-5">
          <Link
            href="/"
            className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            RhythmOS
          </Link>
          <Link
            href="/"
            className="rounded-full px-3 py-2 text-sm text-[var(--ink-muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Back to app
          </Link>
        </header>
        <main className="letter-sheet mx-auto w-full max-w-2xl rounded-[1.75rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-8 sm:px-10 sm:py-10">
          <p className="mb-6 text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
            Manifesto
          </p>
          <FounderLetterBody />
        </main>
      </div>
    </div>
  );
}
