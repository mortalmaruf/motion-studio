import { StudioToolShell, type ToolControlGroup } from '../components/StudioToolShell';
import { getToolById } from '../tools/registry';

const VOICE_CONTROLS: readonly ToolControlGroup[] = [
  {
    label: 'Room character',
    options: ['Dry booth', 'Warm studio', 'Wide hall'],
    defaultValue: 'Dry booth',
  },
  {
    label: 'Pacing',
    options: ['Measured', 'Conversational', 'Tight'],
    defaultValue: 'Measured',
  },
] as const;

export function VoicePage() {
  const tool = getToolById('voice');

  return (
    <StudioToolShell
      tool={tool}
      controlGroups={VOICE_CONTROLS}
      promptPlaceholder="Write short narration lines and note pause timing or emphasis..."
      shellNotice="Preview shell only. Audio generation endpoints are not wired yet, and user scripts will never be logged once enabled."
      aspectClass="aspect-[4/3]"
    />
  );
}
