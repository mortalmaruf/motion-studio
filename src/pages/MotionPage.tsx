import { useState } from 'react';
import { X } from 'lucide-react';
import { StudioToolShell, type ToolControlGroup } from '../components/StudioToolShell';
import { getToolById, type StudioTool } from '../tools/registry';
import { MOTION_HANDOFF_STORAGE_KEY } from '../tools/imageStyles';

const MOTION_CONTROLS: readonly ToolControlGroup[] = [
  {
    label: 'Camera arc',
    options: ['Slow push', 'Orbit pan', 'Low drift'],
    defaultValue: 'Slow push',
  },
  {
    label: 'Tempo',
    options: ['24 fps', '30 fps', 'Loop'],
    defaultValue: '24 fps',
  },
] as const;

interface HandoffPayload {
  dataUrl: string;
  mimeType: string;
  styleLabel?: string;
}

function readHandoff(): HandoffPayload | null {
  try {
    const raw = sessionStorage.getItem(MOTION_HANDOFF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HandoffPayload>;
    if (typeof parsed.dataUrl === 'string' && parsed.dataUrl.length > 0) {
      return {
        dataUrl: parsed.dataUrl,
        mimeType: typeof parsed.mimeType === 'string' ? parsed.mimeType : 'image/jpeg',
        styleLabel:
          typeof parsed.styleLabel === 'string' ? parsed.styleLabel : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function MotionPage() {
  const baseTool = getToolById('motion');
  const [handoff, setHandoff] = useState<HandoffPayload | null>(() => readHandoff());

  const tool: StudioTool = handoff
    ? {
        ...baseTool,
        mediaSrc: handoff.dataUrl,
        mediaAlt: handoff.styleLabel
          ? `Handed-off frame from Image stage (${handoff.styleLabel})`
          : 'Handed-off frame from Image stage',
        tagline: handoff.styleLabel
          ? `Loaded from Image · ${handoff.styleLabel}`
          : 'Loaded from Image stage',
      }
    : baseTool;

  function clearHandoff() {
    sessionStorage.removeItem(MOTION_HANDOFF_STORAGE_KEY);
    setHandoff(null);
  }

  return (
    <div className="min-w-0 space-y-4">
      {handoff && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-accent/40 bg-amber-deep/30 px-4 py-2.5 text-xs text-amber-soft">
          <span className="min-w-0 truncate">
            Received frame from Image stage
            {handoff.styleLabel ? ` · ${handoff.styleLabel}` : ''}
          </span>
          <button
            type="button"
            onClick={clearHandoff}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-accent/40 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-amber-soft transition-colors hover:bg-amber-deep/60"
          >
            <X className="h-3 w-3" />
            Clear
          </button>
        </div>
      )}

      <StudioToolShell
        tool={tool}
        controlGroups={MOTION_CONTROLS}
        promptPlaceholder="Describe camera movement, easing curve, and ambient motion cues..."
        shellNotice="Preview shell only. Motion synthesis stays offline until free-tier model limits are verified against current Cloudflare docs."
        aspectClass="aspect-[4/3]"
      />
    </div>
  );
}
