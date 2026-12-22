import { StudioToolShell, type ToolControlGroup } from '../components/StudioToolShell';
import { getToolById } from '../tools/registry';

const IMAGE_CONTROLS: readonly ToolControlGroup[] = [
  {
    label: 'Frame ratio',
    options: ['1:1', '4:3', '16:9', '9:16'],
    defaultValue: '4:3',
  },
  {
    label: 'Lighting mood',
    options: ['Tungsten key', 'Hard rim', 'Soft haze'],
    defaultValue: 'Tungsten key',
  },
] as const;

export function ImagePage() {
  const tool = getToolById('image');

  return (
    <StudioToolShell
      tool={tool}
      controlGroups={IMAGE_CONTROLS}
      promptPlaceholder="Describe subject, material texture, and warm key light placement..."
      shellNotice="Preview shell only. Workers AI image generation and D1 usage limits will be connected in a later approved milestone."
      aspectClass="aspect-[4/3]"
    />
  );
}
