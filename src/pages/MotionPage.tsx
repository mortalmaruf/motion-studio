import { StudioToolShell, type ToolControlGroup } from '../components/StudioToolShell';
import { getToolById } from '../tools/registry';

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

export function MotionPage() {
  const tool = getToolById('motion');

  return (
    <StudioToolShell
      tool={tool}
      controlGroups={MOTION_CONTROLS}
      promptPlaceholder="Describe camera movement, easing curve, and ambient motion cues..."
      shellNotice="Preview shell only. Motion synthesis stays offline until free-tier model limits are verified against current Cloudflare docs."
      aspectClass="aspect-[4/3]"
    />
  );
}
