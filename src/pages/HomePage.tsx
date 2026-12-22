import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { STUDIO_TOOLS } from '../tools/registry';
import { StatusBadge } from '../components/StatusBadge';

export function HomePage() {
  return (
    <div className="min-w-0 space-y-8 sm:space-y-10">
      {/* Cinematic Hero */}
      <section
        aria-label="Motion Studio overview"
        className="relative min-w-0 overflow-hidden rounded-2xl border border-hairline bg-stage sm:rounded-3xl"
      >
        <div className="relative aspect-[4/5] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
          <img
            src="/media/hero-stage.webp"
            alt="Dark cinema soundstage with a warm tungsten beam illuminating a black obsidian monolith"
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/65 to-obsidian/15 sm:bg-gradient-to-r sm:from-obsidian/95 sm:via-obsidian/60 sm:to-transparent"
          />

          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:justify-center sm:p-8 lg:p-12">
            <div className="max-w-xl space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-soft">
                Original Studio Shell
              </p>

              <h1 className="text-3xl font-semibold leading-[1.08] tracking-tight text-studio-text sm:text-4xl lg:text-5xl">
                Direct light, motion, and voice from one quiet stage.
              </h1>

              <p className="max-w-md text-sm leading-relaxed text-studio-muted sm:text-base">
                Motion Studio is a mobile-first AI media workspace built to run
                lean on Cloudflare Workers with original tooling and clean
                controls.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/image"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:bg-amber-soft"
                >
                  Open Image stage
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-hairline-strong bg-obsidian/70 px-5 py-2.5 text-sm font-medium text-studio-text backdrop-blur-sm transition-colors hover:border-amber-accent/60 hover:text-amber-soft"
                >
                  Studio info
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Gallery */}
      <section aria-labelledby="gallery-heading" className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-studio-dim">
              Workspaces
            </p>
            <h2
              id="gallery-heading"
              className="text-xl font-semibold tracking-tight text-studio-text sm:text-2xl"
            >
              Studio gallery
            </h2>
          </div>
          <p className="font-mono text-[11px] text-studio-dim">
            {STUDIO_TOOLS.length} rooms
          </p>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">
          {STUDIO_TOOLS.map((tool) => (
            <Link
              key={tool.id}
              to={tool.route}
              className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-hairline bg-stage transition-colors hover:border-hairline-strong"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-obsidian">
                {tool.mediaSrc && (
                  <img
                    src={tool.mediaSrc}
                    alt={tool.mediaAlt ?? tool.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-transparent to-obsidian/10"
                />
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <StatusBadge status={tool.status} compact />
                  {tool.specLabel && (
                    <span className="rounded-full border border-hairline-strong/80 bg-obsidian/75 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.12em] text-studio-muted backdrop-blur-sm">
                      {tool.specLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 items-start justify-between gap-4 p-4 sm:p-5">
                <div className="min-w-0 space-y-1">
                  <h3 className="text-lg font-semibold tracking-tight text-studio-text transition-colors group-hover:text-amber-soft">
                    {tool.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-studio-muted">
                    {tool.tagline}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-stage-elevated text-studio-muted transition-colors group-hover:border-amber-accent/60 group-hover:text-amber-accent"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
