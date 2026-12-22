import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, SlidersHorizontal } from 'lucide-react';
import type { StudioTool } from '../tools/registry';
import { StatusBadge } from './StatusBadge';

export interface ToolControlGroup {
  label: string;
  options: readonly string[];
  defaultValue: string;
}

interface StudioToolShellProps {
  tool: StudioTool;
  controlGroups: readonly ToolControlGroup[];
  promptPlaceholder: string;
  shellNotice: string;
  aspectClass?: string;
}

export function StudioToolShell({
  tool,
  controlGroups,
  promptPlaceholder,
  shellNotice,
  aspectClass = 'aspect-[4/3]',
}: StudioToolShellProps) {
  const [selections, setSelections] = useState<Record<string, string>>(() =>
    Object.fromEntries(controlGroups.map((g) => [g.label, g.defaultValue])),
  );
  const [draftNote, setDraftNote] = useState('');

  const handleSelect = (groupLabel: string, value: string) => {
    setSelections((prev) => ({ ...prev, [groupLabel]: value }));
  };

  const isNeedsKey = tool.status === 'needs-key';

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-studio-muted transition-colors hover:text-studio-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to gallery
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-studio-text sm:text-3xl">
              {tool.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-studio-muted">
              {tool.description}
            </p>
          </div>
          <StatusBadge status={tool.status} />
        </div>
      </div>

      {/* Main Split Stage */}
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start">
        {/* Preview Monitor */}
        <section
          aria-label={`${tool.title} preview canvas`}
          className="min-w-0 overflow-hidden rounded-2xl border border-hairline bg-stage"
        >
          <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-2.5">
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim">
              Monitor · {tool.specLabel ?? tool.shortLabel}
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-soft/90">
              {Object.values(selections)[0] ?? 'Ready'}
            </span>
          </div>

          <div className={`relative w-full overflow-hidden bg-obsidian ${aspectClass}`}>
            {tool.mediaSrc && (
              <img
                src={tool.mediaSrc}
                alt={tool.mediaAlt ?? `${tool.title} studio preview`}
                className="h-full w-full object-cover transition-transform duration-700"
              />
            )}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/15 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-4">
              <div className="min-w-0 space-y-0.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-studio-dim">
                  Reference frame
                </p>
                <p className="text-sm font-medium leading-snug text-studio-text">
                  {tool.tagline}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(selections).map(([label, value]) => (
                  <span
                    key={label}
                    className="rounded-md border border-hairline-strong/80 bg-obsidian/80 px-2 py-0.5 font-mono text-[10px] text-studio-muted backdrop-blur-sm"
                  >
                    {value}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Controls Panel (App Shell Only) */}
        <section
          aria-label={`${tool.title} controls`}
          className="flex min-w-0 flex-col justify-between gap-5 rounded-2xl border border-hairline bg-stage p-4 sm:p-5"
        >
          <div className="min-w-0 space-y-5">
            <div className="flex items-center justify-between gap-2 border-b border-hairline pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-amber-accent" />
                <h2 className="text-sm font-semibold tracking-tight text-studio-text">
                  Direction controls
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-studio-dim">
                Shell UI
              </span>
            </div>

            {controlGroups.map((group) => (
              <div key={group.label} className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.options.map((option) => {
                    const selected = selections[group.label] === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => handleSelect(group.label, option)}
                        aria-pressed={selected}
                        className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-amber-accent bg-amber-deep/60 text-amber-soft'
                            : 'border-hairline bg-obsidian/70 text-studio-muted hover:border-hairline-strong hover:text-studio-text'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="space-y-2">
              <label
                htmlFor={`${tool.id}-direction-note`}
                className="block font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim"
              >
                Scene direction
              </label>
              <textarea
                id={`${tool.id}-direction-note`}
                rows={3}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder={promptPlaceholder}
                className="w-full resize-none rounded-xl border border-hairline bg-obsidian px-3 py-2.5 text-sm text-studio-text placeholder:text-studio-dim/80 focus:border-amber-accent focus:outline-none"
              />
              <p className="text-[11px] leading-relaxed text-studio-dim">
                Local draft only. Nothing is sent or logged from this shell.
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-hairline pt-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-hairline bg-obsidian/75 p-3">
              {isNeedsKey ? (
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-accent" />
              ) : (
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-studio-muted" />
              )}
              <p className="text-xs leading-relaxed text-studio-muted">
                {shellNotice}
              </p>
            </div>

            <button
              type="button"
              disabled
              className="flex min-h-[44px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-hairline-strong bg-stage-elevated px-4 py-2.5 text-sm font-medium text-studio-dim"
            >
              {isNeedsKey
                ? 'Requires provider key'
                : 'Generation connects in next phase'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
