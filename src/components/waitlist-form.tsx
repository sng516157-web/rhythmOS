"use client";

import { useState, type FormEvent } from "react";
import { useRhythm } from "@/context/rhythm-context";
import { Button } from "./ui/button";

type Source = "welcome" | "settings" | "manifesto";

type Props = {
  source: Source;
  className?: string;
};

export function WaitlistForm({ source, className = "" }: Props) {
  const { state, dispatch } = useRhythm();
  const joinedAt = state.data.profile.waitlistJoinedAt;
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"joined" | "already" | null>(
    joinedAt ? "already" : null,
  );

  if (status === "joined" || status === "already" || joinedAt) {
    return (
      <p className={`text-sm text-[var(--ink-muted)] ${className}`}>
        {status === "joined"
          ? "You’re on the waiting list. Thank you."
          : "You’re on the waiting list."}
      </p>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        status?: "joined" | "already";
        message?: string;
      };
      if (!res.ok) {
        setError(
          json.message ?? "Could not join the waiting list. Try again later.",
        );
        return;
      }
      const next = json.status === "joined" ? "joined" : "already";
      setStatus(next);
      dispatch({ type: "MARK_WAITLIST_JOINED" });
    } catch {
      setError("Could not join the waiting list. Try again later.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void onSubmit(e)}
      className={`space-y-3 ${className}`}
    >
      <p className="text-sm text-[var(--ink-muted)]">
        Join the waiting list — optional. Begin works either way.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
          <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Email
          </span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-base text-[var(--ink)] shadow-sm placeholder:text-[var(--ink-faint)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          />
        </label>
        <Button type="submit" variant="secondary" disabled={loading || !email.trim()}>
          {loading ? "Joining…" : "Join"}
        </Button>
      </div>
      {error ? (
        <p className="text-sm text-[var(--danger)]" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
