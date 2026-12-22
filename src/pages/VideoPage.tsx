import { StudioToolShell, type ToolControlGroup } from '../components/StudioToolShell';
import { getToolById } from '../tools/registry';

const VIDEO_CONTROLS: readonly ToolControlGroup[] = [
  {
    label: 'Delivery ratio',
    options: ['2.39:1', '16:9', '9:16'],
    defaultValue: '2.39:1',
  },
  {
    label: 'Clip length',
    options: ['4 sec', '6 sec', '10 sec'],
    defaultValue: '4 sec',
  },
] as const;

export function VideoPage() {
  const tool = getToolById('video');

  return (
    <StudioToolShell
      tool={tool}
      controlGroups={VIDEO_CONTROLS}
      promptPlaceholder="Outline shot framing, lighting continuity, and scene transition..."
      shellNotice="Needs key: hosted video generation is rarely free. In a later phase you can bring your own provider key or substitute animated storyboard clips."
      aspectClass="aspect-[4/3]"
    />
  );
}
