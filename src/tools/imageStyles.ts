export type ImageStyleId =
  | 'tungsten-editorial'
  | 'architectural-minimal'
  | 'analog-35mm'
  | 'obsidian-studio'
  | 'soft-haze';

export interface ImageStylePreset {
  id: ImageStyleId;
  label: string;
  shortDescription: string;
  promptSuffix: string;
}

export const PROMPT_MIN_LENGTH = 3;
export const PROMPT_MAX_LENGTH = 300;
export const MOTION_HANDOFF_STORAGE_KEY = 'motion-studio:handoff-image';

export const IMAGE_STYLES: readonly ImageStylePreset[] = [
  {
    id: 'tungsten-editorial',
    label: 'Tungsten Editorial',
    shortDescription: 'Warm key light, deep shadow falloff',
    promptSuffix:
      'editorial cinema lighting, single warm tungsten key light, deep charcoal shadows, natural texture, crisp focus, no text, no watermark',
  },
  {
    id: 'architectural-minimal',
    label: 'Architectural Minimal',
    shortDescription: 'Clean geometry, calm concrete tones',
    promptSuffix:
      'minimalist architectural photography, restrained geometric framing, matte stone and concrete surfaces, directional light, calm negative space, no text, no watermark',
  },
  {
    id: 'analog-35mm',
    label: 'Analog 35mm',
    shortDescription: 'Subtle film grain, honest contrast',
    promptSuffix:
      'shot on 35mm motion picture film, natural halation, fine organic grain, rich midtones, candid lens depth, no text, no watermark',
  },
  {
    id: 'obsidian-studio',
    label: 'Obsidian Studio',
    shortDescription: 'Low-key dark stage, crisp rim edge',
    promptSuffix:
      'dark low-key tabletop studio photography, obsidian backdrop, subtle warm amber rim light outlining subject edges, refined material reflections, no text, no watermark',
  },
  {
    id: 'soft-haze',
    label: 'Soft Haze',
    shortDescription: 'Atmospheric beams, gentle depth',
    promptSuffix:
      'atmospheric soundstage photography, soft diffused haze catching warm directional light beams, layered depth, subdued filmic palette, no text, no watermark',
  },
] as const;

export const IMAGE_STYLE_MAP: Record<ImageStyleId, ImageStylePreset> = {
  'tungsten-editorial': IMAGE_STYLES[0],
  'architectural-minimal': IMAGE_STYLES[1],
  'analog-35mm': IMAGE_STYLES[2],
  'obsidian-studio': IMAGE_STYLES[3],
  'soft-haze': IMAGE_STYLES[4],
};

export function isValidImageStyle(value: unknown): value is ImageStyleId {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(IMAGE_STYLE_MAP, value)
  );
}
