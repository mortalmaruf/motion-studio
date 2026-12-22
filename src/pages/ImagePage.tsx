import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Download,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getToolById } from '../tools/registry';
import {
  IMAGE_STYLES,
  IMAGE_STYLE_MAP,
  MOTION_HANDOFF_STORAGE_KEY,
  PROMPT_MAX_LENGTH,
  PROMPT_MIN_LENGTH,
  type ImageStyleId,
} from '../tools/imageStyles';
import { StatusBadge } from '../components/StatusBadge';
import { TurnstileWidget } from '../components/TurnstileWidget';

interface ConfigResponse {
  ok?: boolean;
  turnstileSiteKey?: string;
}

interface ApiErrorResponse {
  ok?: boolean;
  error?: string;
  limitType?: 'visitor' | 'site';
  resetsAt?: string;
}

interface GeneratedImageState {
  objectUrl: string;
  blob: Blob;
  mimeType: string;
  styleId: ImageStyleId;
  styleLabel: string;
}

const SAMPLE_GALLERY = [
  {
    src: '/media/hero-stage.webp',
    title: 'Soundstage Monolith',
    caption: 'Tungsten key beam in fine haze',
  },
  {
    src: '/media/gallery-image.webp',
    title: 'Basalt & Prism',
    caption: 'Low-key rim light refraction',
  },
  {
    src: '/media/gallery-motion.webp',
    title: 'Kinetic Ribbons',
    caption: 'Long-exposure amber light arc',
  },
  {
    src: '/media/gallery-voice.webp',
    title: 'Vocal Booth',
    caption: 'Macro condenser mesh study',
  },
  {
    src: '/media/gallery-video.webp',
    title: 'Anamorphic Glass',
    caption: 'Cinema lens reflection frame',
  },
] as const;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image data'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image data'));
    reader.readAsDataURL(blob);
  });
}

function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function ImagePage() {
  const tool = getToolById('image');
  const navigate = useNavigate();

  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] =
    useState<ImageStyleId>('tungsten-editorial');
  const [siteKey, setSiteKey] = useState<string>(
    () => (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '',
  );
  const [configLoaded, setConfigLoaded] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [resetNonce, setResetNonce] = useState(0);

  const [loading, setLoading] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [sendingToMotion, setSendingToMotion] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState<{
    message: string;
    resetsAt?: string;
  } | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [generated, setGenerated] = useState<GeneratedImageState | null>(null);

  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/config', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('config'))))
      .then((data: ConfigResponse) => {
        if (data.turnstileSiteKey) {
          setSiteKey(data.turnstileSiteKey);
        }
      })
      .catch(() => {
        // Keep env fallback if configured; UI handles missing siteKey cleanly.
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setConfigLoaded(true);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const trimmedPrompt = prompt.trim();
  const promptValid =
    trimmedPrompt.length >= PROMPT_MIN_LENGTH &&
    trimmedPrompt.length <= PROMPT_MAX_LENGTH;
  const activeStyle = IMAGE_STYLE_MAP[selectedStyle];
  const canGenerate =
    !loading && promptValid && Boolean(siteKey) && Boolean(turnstileToken);

  async function handleGenerate(event: React.FormEvent) {
    event.preventDefault();
    if (!canGenerate) return;

    setLoading(true);
    setErrorMessage(null);
    setLimitHit(null);

    try {
      const response = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          style: selectedStyle,
          turnstileToken,
        }),
      });

      if (response.status === 429) {
        const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
        setLimitHit({
          message:
            data.error ??
            'Daily image limit reached. Limits reset at 00:00 UTC.',
          resetsAt: data.resetsAt,
        });
        setRemaining(0);
        return;
      }

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as ApiErrorResponse;
        setErrorMessage(
          data.error ?? 'Could not generate an image right now. Please try again.',
        );
        return;
      }

      const blob = await response.blob();
      const mimeType = response.headers.get('Content-Type') || blob.type || 'image/jpeg';
      const remainingHeader = response.headers.get('X-Motion-Studio-Remaining');
      if (remainingHeader !== null) {
        const parsed = Number(remainingHeader);
        if (Number.isFinite(parsed)) {
          setRemaining(parsed);
        }
      }

      const nextUrl = URL.createObjectURL(blob);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      objectUrlRef.current = nextUrl;

      setGenerated({
        objectUrl: nextUrl,
        blob,
        mimeType,
        styleId: selectedStyle,
        styleLabel: activeStyle.label,
      });
    } catch {
      setErrorMessage(
        'Network error while reaching /api/image. Please check your connection and try again.',
      );
    } finally {
      setLoading(false);
      setTurnstileToken('');
      setResetNonce((n) => n + 1);
    }
  }

  function handleDownloadJpg() {
    if (!generated) return;
    triggerDownload(generated.objectUrl, `motion-studio-${generated.styleId}.jpg`);
  }

  async function handleDownloadPng() {
    if (!generated) return;
    setDownloadingPng(true);
    try {
      const img = new Image();
      img.decoding = 'sync';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('load failed'));
        img.src = generated.objectUrl;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no canvas');
      ctx.drawImage(img, 0, 0);

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png'),
      );
      if (!pngBlob) throw new Error('encode failed');

      const pngUrl = URL.createObjectURL(pngBlob);
      triggerDownload(pngUrl, `motion-studio-${generated.styleId}.png`);
      setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
    } catch {
      setErrorMessage('PNG conversion failed in this browser. Try Download JPG instead.');
    } finally {
      setDownloadingPng(false);
    }
  }

  async function handleSendToMotion() {
    if (!generated) return;
    setSendingToMotion(true);
    try {
      const dataUrl = await blobToDataUrl(generated.blob);
      sessionStorage.setItem(
        MOTION_HANDOFF_STORAGE_KEY,
        JSON.stringify({
          dataUrl,
          mimeType: generated.mimeType,
          styleLabel: generated.styleLabel,
          createdAt: new Date().toISOString(),
        }),
      );
      navigate('/motion');
    } catch {
      setErrorMessage('Could not save this image to browser storage for Motion.');
    } finally {
      setSendingToMotion(false);
    }
  }

  function handleSendSampleToMotion(sampleSrc: string, title: string) {
    sessionStorage.setItem(
      MOTION_HANDOFF_STORAGE_KEY,
      JSON.stringify({
        dataUrl: sampleSrc,
        mimeType: 'image/webp',
        styleLabel: title,
        createdAt: new Date().toISOString(),
      }),
    );
    navigate('/motion');
  }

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
              Generate original stills via Workers AI (FLUX.1 schnell). Up to
              5 images per visitor and 100 site-wide each day, resetting at
              00:00 UTC.
            </p>
          </div>
          <StatusBadge status={tool.status} />
        </div>
      </div>

      {/* Main Stage */}
      <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        {/* Monitor / Result Canvas */}
        <section
          aria-label="Image output monitor"
          className="min-w-0 overflow-hidden rounded-2xl border border-hairline bg-stage"
        >
          <div className="flex items-center justify-between gap-2 border-b border-hairline px-4 py-2.5">
            <span className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim">
              {generated ? `Output · ${generated.styleLabel}` : `Monitor · ${tool.specLabel}`}
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-amber-soft/90">
              {loading
                ? 'Rendering'
                : remaining !== null
                  ? `${remaining}/5 left`
                  : activeStyle.label}
            </span>
          </div>

          <div className="relative aspect-square w-full overflow-hidden bg-obsidian sm:aspect-[4/3]">
            {loading ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-amber-accent" />
                <div className="space-y-1">
                  <p className="font-display text-base font-medium text-studio-text">
                    Generating frame...
                  </p>
                  <p className="text-xs text-studio-muted">
                    Running FLUX.1 schnell on Cloudflare Workers AI
                  </p>
                </div>
              </div>
            ) : generated ? (
              <img
                src={generated.objectUrl}
                alt="Generated studio frame"
                className="h-full w-full object-contain bg-obsidian"
              />
            ) : (
              <>
                <img
                  src={tool.mediaSrc}
                  alt={tool.mediaAlt ?? 'Image studio preview'}
                  className="h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/15 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-studio-dim">
                    Reference frame
                  </p>
                  <p className="text-sm font-medium leading-snug text-studio-text">
                    Write a prompt and choose a lighting style to generate.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Result Actions */}
          {generated && !loading && (
            <div className="grid grid-cols-2 gap-2.5 border-t border-hairline p-3.5 sm:grid-cols-3 sm:p-4">
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={downloadingPng}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-hairline-strong bg-obsidian px-3 py-2 text-xs font-medium text-studio-text transition-colors hover:border-amber-accent/60 hover:text-amber-soft disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                {downloadingPng ? 'Saving...' : 'Download PNG'}
              </button>

              <button
                type="button"
                onClick={handleDownloadJpg}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-hairline-strong bg-obsidian px-3 py-2 text-xs font-medium text-studio-text transition-colors hover:border-amber-accent/60 hover:text-amber-soft"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Download JPG
              </button>

              <button
                type="button"
                onClick={() => void handleSendToMotion()}
                disabled={sendingToMotion}
                className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-accent px-3 py-2 text-xs font-semibold text-obsidian transition-colors hover:bg-amber-soft disabled:opacity-60 sm:col-span-1"
              >
                {sendingToMotion ? 'Sending...' : 'Send to Motion'}
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          )}
        </section>

        {/* Controls Form */}
        <form
          onSubmit={(e) => void handleGenerate(e)}
          aria-label="Image generation controls"
          className="min-w-0 space-y-5 rounded-2xl border border-hairline bg-stage p-3.5 sm:p-5"
        >
          {/* Prompt */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="image-prompt"
                className="font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim"
              >
                Prompt
              </label>
              <span
                className={`font-mono text-[11px] ${
                  trimmedPrompt.length > PROMPT_MAX_LENGTH
                    ? 'text-amber-soft'
                    : 'text-studio-dim'
                }`}
              >
                {prompt.length} / {PROMPT_MAX_LENGTH}
              </span>
            </div>

            <textarea
              id="image-prompt"
              rows={4}
              maxLength={PROMPT_MAX_LENGTH}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A minimalist brushed-metal coffee carafe on dark slate lit by a warm amber beam..."
              className="w-full resize-none rounded-xl border border-hairline bg-obsidian px-3 py-2.5 text-sm leading-relaxed text-studio-text placeholder:text-studio-dim/80 focus:border-amber-accent focus:outline-none"
            />
            <p className="text-[11px] text-studio-dim">
              {PROMPT_MIN_LENGTH}–{PROMPT_MAX_LENGTH} characters. Prompts are
              never logged.
            </p>
          </div>

          {/* Style Chips */}
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim">
              Style preset
            </p>
            <div className="flex flex-wrap gap-2">
              {IMAGE_STYLES.map((style) => {
                const selected = selectedStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setSelectedStyle(style.id)}
                    aria-pressed={selected}
                    className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selected
                        ? 'border-amber-accent bg-amber-deep/60 text-amber-soft'
                        : 'border-hairline bg-obsidian/70 text-studio-muted hover:border-hairline-strong hover:text-studio-text'
                    }`}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-studio-dim">
              {activeStyle.shortDescription}
            </p>
          </div>

          {/* Turnstile Verification */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-accent" />
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-studio-dim">
                Human check
              </p>
            </div>

            {siteKey ? (
              <TurnstileWidget
                siteKey={siteKey}
                resetNonce={resetNonce}
                onToken={(token) => {
                  setTurnstileToken(token);
                  setErrorMessage(null);
                }}
                onExpire={() => setTurnstileToken('')}
                onError={() => setTurnstileToken('')}
              />
            ) : (
              <div className="rounded-xl border border-hairline bg-obsidian/80 px-3 py-2.5 text-xs leading-relaxed text-studio-muted">
                {configLoaded
                  ? 'Turnstile site key is not set yet. Add TURNSTILE_SITE_KEY in your Cloudflare Worker settings to enable generation.'
                  : 'Loading verification check...'}
              </div>
            )}
          </div>

          {/* Errors */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-amber-accent/40 bg-amber-deep/35 p-3 text-xs leading-relaxed text-amber-soft"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-accent" />
              <p>{errorMessage}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={!canGenerate}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-accent px-4 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-amber-soft disabled:cursor-not-allowed disabled:bg-stage-elevated disabled:text-studio-dim disabled:border disabled:border-hairline-strong"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating frame...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate image
              </>
            )}
          </button>

          <p className="text-center font-mono text-[11px] text-studio-dim">
            {remaining !== null
              ? `${remaining} of 5 left today · resets 00:00 UTC`
              : '5/visitor · 100/site daily · resets 00:00 UTC'}
          </p>
        </form>
      </div>

      {/* Friendly 429 Limit State + Sample Gallery */}
      {limitHit && (
        <section
          aria-labelledby="limit-reached-heading"
          className="min-w-0 space-y-5 rounded-2xl border border-amber-accent/40 bg-stage p-4 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-accent" />
            <div className="min-w-0 space-y-1">
              <h2
                id="limit-reached-heading"
                className="text-base font-semibold text-studio-text"
              >
                Daily studio limit reached
              </h2>
              <p className="text-sm leading-relaxed text-studio-muted">
                {limitHit.message}
              </p>
              <p className="font-mono text-[11px] text-amber-soft">
                In the meantime, explore the sample studio frames below.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SAMPLE_GALLERY.map((sample) => (
              <article
                key={sample.src}
                className="overflow-hidden rounded-xl border border-hairline bg-obsidian"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={sample.src}
                    alt={sample.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-studio-text">
                      {sample.title}
                    </h3>
                    <p className="truncate text-xs text-studio-dim">
                      {sample.caption}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleSendSampleToMotion(sample.src, sample.title)
                    }
                    className="shrink-0 rounded-lg border border-hairline-strong px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-amber-soft transition-colors hover:border-amber-accent"
                  >
                    Motion
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
