export type ToolStatus = 'live' | 'preview' | 'needs-key';

export type ToolId = 'home' | 'image' | 'motion' | 'voice' | 'video' | 'about';

export interface StudioTool {
  id: ToolId;
  title: string;
  route: string;
  status: ToolStatus;
  shortLabel: string;
  tagline: string;
  description: string;
  specLabel?: string;
  mediaSrc?: string;
  mediaAlt?: string;
  isStudioSurface?: boolean;
}

export const TOOL_REGISTRY: readonly StudioTool[] = [
  {
    id: 'home',
    title: 'Home',
    route: '/',
    status: 'live',
    shortLabel: 'Stage',
    tagline: 'Overview & studio gallery',
    description:
      'A dark, mobile-first portfolio media studio uniting still imagery, kinetic motion, voice synthesis, and cinema video workflows.',
  },
  {
    id: 'image',
    title: 'Image',
    route: '/image',
    status: 'preview',
    shortLabel: 'Stills',
    tagline: 'Composed frames with tungsten light control',
    description:
      'Frame editorial stills, product studies, and atmospheric backdrops with deliberate lens ratios and lighting direction.',
    specLabel: '4:3 · STILLS',
    mediaSrc: '/media/gallery-image.webp',
    mediaAlt: 'Matte black basalt stone and smoked glass prism lit by warm amber rim light',
    isStudioSurface: true,
  },
  {
    id: 'motion',
    title: 'Motion',
    route: '/motion',
    status: 'preview',
    shortLabel: 'Motion',
    tagline: 'Sculpted camera arcs & kinetic transitions',
    description:
      'Direct fluid camera sweeps, shutter pacing, and smooth transition curves across still frames and sequence beats.',
    specLabel: '24 FPS · ARCS',
    mediaSrc: '/media/gallery-motion.webp',
    mediaAlt: 'Long-exposure warm amber kinetic light ribbons curving through obsidian shadow',
    isStudioSurface: true,
  },
  {
    id: 'voice',
    title: 'Voice',
    route: '/voice',
    status: 'preview',
    shortLabel: 'Audio',
    tagline: 'Dry booth narration & vocal pacing',
    description:
      'Draft narration takes with tonal warmth, deliberate breath pauses, and broadcast-ready room character.',
    specLabel: '48 KHZ · BOOTH',
    mediaSrc: '/media/gallery-voice.webp',
    mediaAlt: 'Dark matte condenser microphone inside an acoustic booth with warm amber glow',
    isStudioSurface: true,
  },
  {
    id: 'video',
    title: 'Video',
    route: '/video',
    status: 'needs-key',
    shortLabel: 'Cinema',
    tagline: 'Long-form sequences & anamorphic grading',
    description:
      'Assemble multi-shot cinema cuts with anamorphic aspect control. Video generation requires an external provider key or free-tier fallback.',
    specLabel: '2.39:1 · CUT',
    mediaSrc: '/media/gallery-video.webp',
    mediaAlt: 'Anamorphic cinema camera lens with matte box catching a warm tungsten flare',
    isStudioSurface: true,
  },
  {
    id: 'about',
    title: 'About',
    route: '/about',
    status: 'live',
    shortLabel: 'Info',
    tagline: 'Architecture, free-tier rules & API health',
    description:
      'How Motion Studio is engineered on free tiers, its single-Worker architecture, and live backend health status.',
  },
] as const;

export const STUDIO_TOOLS: readonly StudioTool[] = TOOL_REGISTRY.filter(
  (tool) => tool.isStudioSurface,
);

export function getToolById(id: ToolId): StudioTool {
  const found = TOOL_REGISTRY.find((tool) => tool.id === id);
  if (!found) {
    throw new Error(`Unknown tool id: ${id}`);
  }
  return found;
}

export function getToolByRoute(route: string): StudioTool | undefined {
  return TOOL_REGISTRY.find((tool) => tool.route === route);
}
