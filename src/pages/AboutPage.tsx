import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, RefreshCw, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { TOOL_REGISTRY } from '../tools/registry';
import { StatusBadge } from '../components/StatusBadge';

interface HealthPayload {
  ok: boolean;
  service: string;
  status: string;
  timestamp: string;
}

const PRINCIPLES = [
  {
    icon: Wallet,
    title: 'Free tiers only',
    body: 'Designed to deploy on Cloudflare Workers Free with static assets served at zero extra cost and no card required for this app shell.',
  },
  {
    icon: ShieldCheck,
    title: 'Security by default',
    body: 'No secrets in the repository or client bundle. API inputs are validated server-side, and user keys or prompts are never logged.',
  },
  {
    icon: Smartphone,
    title: 'Phone-first workflow',
    body: 'Built from 360px width upward with a thumb-friendly bottom tab bar, zero horizontal scroll, and GitHub-driven dashboard deploys.',
  },
] as const;

export function AboutPage() {
  const [payload, setPayload] = useState<HealthPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/health', {
        method: 'GET',
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as HealthPayload;
      setPayload(data);
    } catch {
      setPayload(null);
      setError('Could not reach /api/health from this origin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return (
    <div className="min-w-0 space-y-8">
      {/* Header */}
      <section className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-soft">
          About Motion Studio
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-studio-text sm:text-3xl">
          Original portfolio AI media studio
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-studio-muted sm:text-base">
          One React + Vite + TypeScript front end paired with a single
          Cloudflare Worker serving static assets and `/api` routes. Every
          visual and workspace in this app is original.
        </p>
      </section>

      {/* Live Health Card */}
      <section
        aria-labelledby="health-heading"
        className="min-w-0 rounded-2xl border border-hairline bg-stage p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2
              className={`h-4 w-4 ${
                payload?.ok ? 'text-amber-accent' : 'text-studio-dim'
              }`}
            />
            <h2
              id="health-heading"
              className="text-sm font-semibold tracking-tight text-studio-text"
            >
              Worker API health check
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void checkHealth()}
            disabled={loading}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-hairline-strong bg-obsidian px-3 py-1.5 font-mono text-[11px] text-studio-text transition-colors hover:border-amber-accent/60 hover:text-amber-soft disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Checking' : 'Re-check'}
          </button>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-hairline bg-obsidian p-3.5 font-mono text-xs leading-relaxed text-studio-muted">
          <p className="mb-2 text-[11px] text-studio-dim">GET /api/health</p>
          {loading && !payload && <p>Checking endpoint...</p>}
          {error && <p className="text-amber-soft">{error}</p>}
          {payload && (
            <pre className="whitespace-pre-wrap break-all text-studio-text">
              {JSON.stringify(payload, null, 2)}
            </pre>
          )}
        </div>
      </section>

      {/* Principles */}
      <section aria-labelledby="principles-heading" className="min-w-0 space-y-4">
        <h2
          id="principles-heading"
          className="text-lg font-semibold tracking-tight text-studio-text"
        >
          Project guardrails
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="rounded-2xl border border-hairline bg-stage p-4 sm:p-5"
              >
                <Icon className="mb-3 h-5 w-5 text-amber-accent" strokeWidth={1.75} />
                <h3 className="text-sm font-semibold text-studio-text">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-studio-muted">
                  {item.body}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Tool Registry Table */}
      <section aria-labelledby="registry-heading" className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2
            id="registry-heading"
            className="text-lg font-semibold tracking-tight text-studio-text"
          >
            Registered routes
          </h2>
          <span className="font-mono text-[11px] text-studio-dim">
            src/tools/registry.ts
          </span>
        </div>

        <ul className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-stage">
          {TOOL_REGISTRY.map((tool) => (
            <li
              key={tool.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-stage-elevated/60"
            >
              <div className="min-w-0 flex-1">
                <Link
                  to={tool.route}
                  className="text-sm font-medium text-studio-text hover:text-amber-soft"
                >
                  {tool.title}
                </Link>
                <p className="truncate font-mono text-[11px] text-studio-dim">
                  {tool.route}
                </p>
              </div>
              <StatusBadge status={tool.status} compact />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
