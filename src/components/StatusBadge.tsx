import type { ToolStatus } from '../tools/registry';

interface StatusBadgeProps {
  status: ToolStatus;
  compact?: boolean;
}

const STATUS_META: Record<ToolStatus, { label: string; dotClass: string; badgeClass: string }> = {
  live: {
    label: 'Live',
    dotClass: 'bg-amber-accent',
    badgeClass: 'border-amber-accent/40 bg-amber-deep/45 text-amber-soft',
  },
  preview: {
    label: 'Preview',
    dotClass: 'bg-studio-text/80',
    badgeClass: 'border-hairline-strong bg-stage-elevated text-studio-text',
  },
  'needs-key': {
    label: 'Needs key',
    dotClass: 'border border-amber-accent/80 bg-transparent',
    badgeClass: 'border-hairline-strong bg-obsidian text-studio-muted',
  },
};

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = STATUS_META[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-mono uppercase tracking-[0.12em] ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
      } ${meta.badgeClass}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
      />
      {meta.label}
    </span>
  );
}
