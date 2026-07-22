"use client";

import { useState } from "react";
import { useRhythm } from "@/context/rhythm-context";
import { generateLivingScoreBar, localDateKey } from "@/lib/living-score";
import { playLivingScoreBar } from "@/lib/living-score-audio";
import { LivingScoreBarView } from "../living-score-bar";
import { Button } from "../ui/button";
import { Textarea } from "../ui/textarea";

export function ReflectScreen() {
  const { state, dispatch } = useRhythm();
  const [movedForward, setMovedForward] = useState("");
  const [feltWrong, setFeltWrong] = useState("");
  const [remember, setRemember] = useState("");

  const rhythm = state.data.activeRhythm;
  const todayBar = rhythm ? generateLivingScoreBar(rhythm) : null;

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-6 px-2 py-8">
      <header className="space-y-3">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--ink-muted)]">
          Reflection
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl text-[var(--ink)]">
          Close this rhythm gently
        </h1>
        <p className="text-[var(--ink-muted)]">
          Three short notes for the next composition
          {rhythm ? ` — after “${rhythm.title}”` : ""}. Write a few words under
          each question, then save your reflection.
        </p>
      </header>

      {todayBar ? (
        <aside className="space-y-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4">
          <p className="text-[var(--ink)]">
            This rhythm&apos;s bar — the shape of what you actually did.
          </p>
          <p className="text-sm text-[var(--ink-muted)]">{todayBar.summary}</p>
          <LivingScoreBarView bar={todayBar} compact />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={todayBar.events.length === 0}
              onClick={() => playLivingScoreBar(todayBar)}
            >
              Play this bar
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                dispatch({
                  type: "OPEN_LIVING_SCORE",
                  date: localDateKey(rhythm!.createdAt),
                })
              }
            >
              View in Living Score
            </Button>
          </div>
        </aside>
      ) : null}

      <Textarea
        label="What moved forward in this rhythm?"
        value={movedForward}
        onChange={(e) => setMovedForward(e.target.value)}
      />
      <Textarea
        label="Where did the rhythm feel wrong?"
        value={feltWrong}
        onChange={(e) => setFeltWrong(e.target.value)}
      />
      <Textarea
        label="What should the next composition remember?"
        value={remember}
        onChange={(e) => setRemember(e.target.value)}
      />

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() =>
            dispatch({
              type: "SAVE_REFLECTION",
              skipped: false,
              answers: { movedForward, feltWrong, remember },
            })
          }
        >
          Save reflection
        </Button>
        <Button
          variant="ghost"
          onClick={() =>
            dispatch({
              type: "SAVE_REFLECTION",
              skipped: true,
              answers: { movedForward: "", feltWrong: "", remember: "" },
            })
          }
        >
          Skip
        </Button>
      </div>
    </section>
  );
}
