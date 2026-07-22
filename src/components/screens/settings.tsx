"use client";

import { useRhythm } from "@/context/rhythm-context";
import type { ThemeSetting } from "@/lib/types";
import { Button } from "../ui/button";
import { WaitlistForm } from "../waitlist-form";

export function SettingsScreen() {
  const { state, dispatch } = useRhythm();
  const { theme, motionEnabled } = state.data.settings;

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-8 px-2 py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
            Settings
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
            Preferences &amp; privacy
          </h1>
        </div>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "SET_VIEW", view: "capture" })}
        >
          Back
        </Button>
      </header>

      <div className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Theme</h2>
        <div className="flex flex-wrap gap-2">
          {(["system", "light", "dark"] as ThemeSetting[]).map((value) => (
            <Button
              key={value}
              variant={theme === value ? "primary" : "secondary"}
              className="capitalize"
              onClick={() => dispatch({ type: "SET_THEME", theme: value })}
            >
              {value}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Motion</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Gentle transitions stay soft. System reduced-motion is always
          respected.
        </p>
        <Button
          variant={motionEnabled ? "primary" : "secondary"}
          onClick={() =>
            dispatch({ type: "SET_MOTION", enabled: !motionEnabled })
          }
        >
          {motionEnabled ? "Motion on" : "Motion off"}
        </Button>
      </div>

      <div className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Projects</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Manage soft threads and optional focus on the Projects screen.
        </p>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "SET_VIEW", view: "projects" })}
        >
          Open Projects
        </Button>
      </div>

      <div className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Waiting list</h2>
        <WaitlistForm source="settings" />
      </div>

      <div className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Privacy</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--ink-muted)]">
          <li>
            Rhythm history, reflections, projects, focus, corrections, and
            settings stay in this browser&apos;s local storage.
          </li>
          <li>Clearing site data or using erase below will remove them.</li>
          <li>
            When you compose or adjust a rhythm, or when Looking back runs, this
            app&apos;s server sends your capture or adjustment text to DeepSeek
            (look-back also includes the previous composition&apos;s note
            titles and linked reflection fields) along with recent reflections,
            remembered preferences, local time of day, and (when set) project
            names and focus — never your Living Score audio. Operators may
            configure a server-side relay to another RhythmOS host they trust;
            that host receives the same request body. There is no cloud account
            or cross-device sync.
          </li>
          <li>
            If you join the waiting list, your email is sent to this app&apos;s
            server and stored in Neon Postgres — separate from DeepSeek rhythm
            payloads and never used for Living Score audio.
          </li>
          <li>
            The Living Score composition is generated and played entirely in
            this browser from your rhythm history — it is never uploaded.
          </li>
        </ul>
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            className="text-sm font-medium text-[var(--accent)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            onClick={() => dispatch({ type: "OPEN_FOUNDER_LETTER" })}
          >
            Why RhythmOS
          </button>
          <a
            href="/manifesto"
            className="inline-flex text-sm font-medium text-[var(--accent)] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Read the manifesto
          </a>
        </div>
      </div>

      <div className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Living Score demo</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Replay the short introduction. It is not saved in your history.
        </p>
        <Button
          variant="secondary"
          onClick={() => dispatch({ type: "OPEN_SCORE_DEMO_REPLAY" })}
        >
          Replay demo
        </Button>
      </div>

      <div className="space-y-3 rounded-3xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-5 py-4">
        <h2 className="font-medium text-[var(--ink)]">Erase local data</h2>
        <p className="text-sm text-[var(--ink-muted)]">
          Deletes rhythms, reflections, corrections, projects, focus, Living
          Score history, and preferences stored on this device.
        </p>
        <Button
          variant="danger"
          onClick={() => {
            if (
              window.confirm(
                "Erase all RhythmOS data stored in this browser?",
              )
            ) {
              dispatch({ type: "ERASE_ALL" });
            }
          }}
        >
          Erase everything
        </Button>
      </div>
    </section>
  );
}
