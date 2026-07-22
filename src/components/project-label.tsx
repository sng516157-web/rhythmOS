"use client";

import {
  formatFocusEndLabel,
  projectName,
} from "@/lib/projects";
import type { Project } from "@/lib/types";

export function ProjectLabel({
  projectId,
  projectName: snapshot,
  projects,
  className = "",
}: {
  projectId?: string;
  projectName?: string;
  projects: Project[];
  className?: string;
}) {
  const name = projectName(projects, projectId, snapshot);
  if (!name) return null;
  return (
    <span
      className={`text-xs uppercase tracking-[0.14em] text-[var(--ink-muted)] ${className}`}
    >
      {name}
    </span>
  );
}

export function FocusBanner({
  projectName: name,
  endsOn,
}: {
  projectName: string;
  endsOn: string;
}) {
  return (
    <p
      className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--surface)] px-4 py-3 text-sm text-[var(--ink)]"
      role="status"
    >
      Focus through {formatFocusEndLabel(endsOn)} · {name}
    </p>
  );
}
