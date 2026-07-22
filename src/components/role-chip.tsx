import type { NoteRole } from "@/lib/types";

const LABELS: Record<NoteRole, string> = {
  anchor: "Fixed",
  deep: "Deep focus",
  admin: "Quick",
  optional: "Optional",
};

export function roleLabel(role: NoteRole | undefined): string | undefined {
  return role ? LABELS[role] : undefined;
}

export function RoleChip({ role }: { role?: NoteRole }) {
  const label = roleLabel(role);
  if (!label) return null;
  return (
    <span className="text-xs uppercase tracking-[0.14em] text-[var(--ink-faint)]">
      {label}
    </span>
  );
}
