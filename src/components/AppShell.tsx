import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Aperture,
  AudioLines,
  Clapperboard,
  Film,
  Home,
  Info,
} from 'lucide-react';
import { TOOL_REGISTRY, type ToolId } from '../tools/registry';
import { StatusBadge } from './StatusBadge';

const TOOL_ICONS: Record<ToolId, typeof Home> = {
  home: Home,
  image: Aperture,
  motion: Film,
  voice: AudioLines,
  video: Clapperboard,
  about: Info,
};

type HealthState = 'checking' | 'online' | 'offline';

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-accent/40 bg-amber-deep/50">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="2"
            y="2.5"
            width="12"
            height="11"
            rx="2"
            stroke="#E5A93C"
            strokeWidth="1.5"
          />
          <path
            d="M6.5 5.75L10.5 8L6.5 10.25V5.75Z"
            fill="#E5A93C"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-semibold tracking-tight text-studio-text">
          Motion Studio
        </p>
        <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-studio-dim">
          AI Media Stage
        </p>
      </div>
    </div>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const [health, setHealth] = useState<HealthState>('checking');

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('bad status'))))
      .then((data: { ok?: boolean }) => {
        setHealth(data.ok ? 'online' : 'offline');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setHealth('offline');
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  const healthLabel =
    health === 'online'
      ? 'API online'
      : health === 'offline'
        ? 'API unreachable'
        : 'Checking API';

  return (
    <div className="relative min-h-dvh w-full max-w-full overflow-x-clip bg-obsidian text-studio-text">
      {/* Desktop Left Side Rail */}
      <aside
        aria-label="Primary studio navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-hairline bg-stage/95 backdrop-blur-md md:flex lg:w-64"
      >
        <div className="border-b border-hairline px-5 py-5">
          <NavLink to="/" className="block rounded-lg focus-visible:outline-amber-accent">
            <BrandMark />
          </NavLink>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.18em] text-studio-dim">
            Studio
          </p>
          <ul className="space-y-1">
            {TOOL_REGISTRY.map((tool) => {
              const Icon = TOOL_ICONS[tool.id];
              return (
                <li key={tool.id}>
                  <NavLink
                    to={tool.route}
                    end={tool.route === '/'}
                    className={({ isActive }) =>
                      `group relative flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-stage-elevated text-studio-text'
                          : 'text-studio-muted hover:bg-stage-hover/70 hover:text-studio-text'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-amber-accent"
                          />
                        )}
                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            className={`h-4 w-4 shrink-0 transition-colors ${
                              isActive
                                ? 'text-amber-accent'
                                : 'text-studio-dim group-hover:text-studio-muted'
                            }`}
                            strokeWidth={1.75}
                          />
                          <span className="truncate">{tool.title}</span>
                        </span>
                        {tool.status !== 'live' && (
                          <StatusBadge status={tool.status} compact />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-hairline p-4">
          <NavLink
            to="/about"
            className="flex items-center justify-between rounded-xl border border-hairline bg-obsidian/70 px-3 py-2.5 text-xs transition-colors hover:border-hairline-strong"
          >
            <span className="flex items-center gap-2 text-studio-muted">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  health === 'online'
                    ? 'bg-amber-accent'
                    : health === 'offline'
                      ? 'bg-studio-dim'
                      : 'animate-pulse bg-amber-accent/50'
                }`}
              />
              <span className="font-mono text-[11px]">{healthLabel}</span>
            </span>
            <span className="font-mono text-[10px] text-studio-dim">/health</span>
          </NavLink>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-hairline bg-obsidian/90 px-4 backdrop-blur-md md:hidden">
        <NavLink to="/" className="min-w-0">
          <BrandMark />
        </NavLink>
        <NavLink
          to="/about"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-stage px-2.5 py-1 font-mono text-[10px] text-studio-muted"
          aria-label={`API status: ${healthLabel}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              health === 'online'
                ? 'bg-amber-accent'
                : health === 'offline'
                  ? 'bg-studio-dim'
                  : 'animate-pulse bg-amber-accent/50'
            }`}
          />
          {health === 'online' ? 'API' : health === 'offline' ? 'OFF' : '...'}
        </NavLink>
      </header>

      {/* Main Content Area */}
      <main className="studio-grain min-h-[calc(100dvh-3.5rem)] w-full min-w-0 px-4 pt-5 pb-24 md:min-h-dvh md:pl-60 md:pr-0 md:pt-0 md:pb-0 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl min-w-0 md:px-8 md:py-8 lg:px-10 lg:py-10">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (rendered directly from TOOL_REGISTRY) */}
      <nav
        aria-label="Mobile studio navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-stage/95 px-1 pt-1.5 backdrop-blur-md md:hidden"
      >
        <ul className="grid grid-cols-6 gap-0.5">
          {TOOL_REGISTRY.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];
            return (
              <li key={tool.id} className="min-w-0">
                <NavLink
                  to={tool.route}
                  end={tool.route === '/'}
                  className={({ isActive }) =>
                    `relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1 transition-colors ${
                      isActive
                        ? 'text-amber-soft'
                        : 'text-studio-dim hover:text-studio-muted'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0 left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full bg-amber-accent"
                        />
                      )}
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          isActive ? 'text-amber-accent' : ''
                        }`}
                        strokeWidth={isActive ? 2 : 1.7}
                      />
                      <span className="max-w-full truncate text-[10px] font-medium leading-none tracking-tight">
                        {tool.title}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
