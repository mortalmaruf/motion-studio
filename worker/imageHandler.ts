import {
  IMAGE_STYLE_MAP,
  PROMPT_MAX_LENGTH,
  PROMPT_MIN_LENGTH,
  isValidImageStyle,
} from '../src/tools/imageStyles.ts';

export const IMAGE_MODEL_ID = '@cf/black-forest-labs/flux-1-schnell';
export const DAILY_VISITOR_LIMIT = 5;
export const DAILY_SITE_LIMIT = 100;
const MAX_BODY_BYTES = 4096;
const MAX_TURNSTILE_TOKEN_LENGTH = 2048;
const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 10_000;

export const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
} as const;

export interface WorkerEnv {
  AI: Ai;
  DB: D1Database;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  IP_HASH_SALT?: string;
}

export interface ImageHandlerDeps {
  verifyTurnstile?: (
    token: string,
    secret: string,
    remoteIp: string | null,
  ) => Promise<boolean>;
  generateImageBytes?: (env: WorkerEnv, prompt: string) => Promise<Uint8Array>;
  now?: () => Date;
}

interface ImageRequestBody {
  prompt?: unknown;
  style?: unknown;
  turnstileToken?: unknown;
}

interface TurnstileVerifyResponse {
  success?: boolean;
}

export function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...JSON_HEADERS,
      ...extraHeaders,
    },
  });
}

function getNextUtcMidnightIso(now: Date): string {
  const next = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0),
  );
  return next.toISOString();
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
  if (forwarded) return forwarded;

  return 'unknown';
}

export async function hashVisitorIp(
  ip: string,
  salt: string,
  dayUtc: string,
): Promise<string> {
  const input = new TextEncoder().encode(`${salt}:${dayUtc}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function detectImageMime(
  bytes: Uint8Array,
): 'image/jpeg' | 'image/png' | 'image/webp' {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return 'image/jpeg';
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function readJsonWithLimit(request: Request): Promise<ImageRequestBody | null> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength) {
    const parsedLength = Number(contentLength);
    if (!Number.isFinite(parsedLength) || parsedLength > MAX_BODY_BYTES) {
      return null;
    }
  }

  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(merged));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as ImageRequestBody;
  } catch {
    return null;
  }
}

async function defaultVerifyTurnstile(
  token: string,
  secret: string,
  remoteIp: string | null,
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TURNSTILE_TIMEOUT_MS);

  try {
    const payload: Record<string, string> = {
      secret,
      response: token,
    };
    if (remoteIp && remoteIp !== 'unknown') {
      payload.remoteip = remoteIp;
    }

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) return false;
    const result = (await response.json()) as TurnstileVerifyResponse;
    return result.success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function defaultGenerateImageBytes(
  env: WorkerEnv,
  prompt: string,
): Promise<Uint8Array> {
  const result = (await env.AI.run(
    IMAGE_MODEL_ID as Parameters<Ai['run']>[0],
    {
      prompt,
      steps: 4,
    },
  )) as unknown;

  if (result && typeof result === 'object' && 'image' in result) {
    const imageValue = (result as { image?: unknown }).image;
    if (typeof imageValue === 'string' && imageValue.length > 0) {
      return decodeBase64ToBytes(imageValue);
    }
  }

  if (result instanceof Uint8Array) {
    return result;
  }

  if (result instanceof ReadableStream) {
    const buffer = await new Response(result).arrayBuffer();
    return new Uint8Array(buffer);
  }

  throw new Error('Unexpected model output format');
}

async function ensureUsageTables(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(
      `CREATE TABLE IF NOT EXISTS image_usage_visitor (
        day_utc TEXT NOT NULL,
        visitor_hash TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (day_utc, visitor_hash)
      )`,
    ),
    db.prepare(
      `CREATE TABLE IF NOT EXISTS image_usage_daily (
        day_utc TEXT NOT NULL PRIMARY KEY,
        count INTEGER NOT NULL DEFAULT 0
      )`,
    ),
  ]);
}

async function rollbackVisitorCount(
  db: D1Database,
  dayUtc: string,
  visitorHash: string,
): Promise<void> {
  await db
    .prepare(
      'UPDATE image_usage_visitor SET count = MAX(0, count - 1) WHERE day_utc = ? AND visitor_hash = ?',
    )
    .bind(dayUtc, visitorHash)
    .run();
}

async function rollbackUsageCounts(
  db: D1Database,
  dayUtc: string,
  visitorHash: string,
): Promise<void> {
  await db.batch([
    db
      .prepare(
        'UPDATE image_usage_visitor SET count = MAX(0, count - 1) WHERE day_utc = ? AND visitor_hash = ?',
      )
      .bind(dayUtc, visitorHash),
    db
      .prepare(
        'UPDATE image_usage_daily SET count = MAX(0, count - 1) WHERE day_utc = ?',
      )
      .bind(dayUtc),
  ]);
}

export async function handleImageRequest(
  request: Request,
  env: WorkerEnv,
  deps: ImageHandlerDeps = {},
): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse(
      { ok: false, error: 'Method not allowed' },
      405,
      { Allow: 'POST' },
    );
  }

  const contentType = request.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      { ok: false, error: 'Request must be application/json.' },
      400,
    );
  }

  const body = await readJsonWithLimit(request);
  if (!body) {
    return jsonResponse(
      { ok: false, error: 'Invalid or oversized JSON request body.' },
      400,
    );
  }

  if (typeof body.prompt !== 'string') {
    return jsonResponse(
      { ok: false, error: `Prompt must be between ${PROMPT_MIN_LENGTH} and ${PROMPT_MAX_LENGTH} characters.` },
      400,
    );
  }
  const prompt = body.prompt.trim();
  if (prompt.length < PROMPT_MIN_LENGTH || prompt.length > PROMPT_MAX_LENGTH) {
    return jsonResponse(
      { ok: false, error: `Prompt must be between ${PROMPT_MIN_LENGTH} and ${PROMPT_MAX_LENGTH} characters.` },
      400,
    );
  }

  if (!isValidImageStyle(body.style)) {
    return jsonResponse(
      { ok: false, error: 'Please select a valid style preset.' },
      400,
    );
  }

  if (typeof body.turnstileToken !== 'string') {
    return jsonResponse(
      { ok: false, error: 'Missing human verification token.' },
      400,
    );
  }
  const turnstileToken = body.turnstileToken.trim();
  if (
    turnstileToken.length === 0 ||
    turnstileToken.length > MAX_TURNSTILE_TOKEN_LENGTH
  ) {
    return jsonResponse(
      { ok: false, error: 'Invalid human verification token.' },
      400,
    );
  }

  if (
    !env.DB ||
    !env.AI ||
    !env.TURNSTILE_SECRET_KEY ||
    !env.IP_HASH_SALT
  ) {
    return jsonResponse(
      { ok: false, error: 'Image studio is not fully configured yet.' },
      503,
    );
  }

  const clientIp = getClientIp(request);
  const verifyTurnstile = deps.verifyTurnstile ?? defaultVerifyTurnstile;
  const verified = await verifyTurnstile(
    turnstileToken,
    env.TURNSTILE_SECRET_KEY,
    clientIp,
  );
  if (!verified) {
    return jsonResponse(
      {
        ok: false,
        error: 'Human verification failed or expired. Please complete the check and try again.',
      },
      403,
    );
  }

  const now = (deps.now ?? (() => new Date()))();
  const dayUtc = now.toISOString().slice(0, 10);
  const resetsAt = getNextUtcMidnightIso(now);
  const visitorHash = await hashVisitorIp(clientIp, env.IP_HASH_SALT, dayUtc);

  await ensureUsageTables(env.DB);

  await env.DB.batch([
    env.DB.prepare(
      'INSERT OR IGNORE INTO image_usage_visitor (day_utc, visitor_hash, count) VALUES (?, ?, 0)',
    ).bind(dayUtc, visitorHash),
    env.DB.prepare(
      'INSERT OR IGNORE INTO image_usage_daily (day_utc, count) VALUES (?, 0)',
    ).bind(dayUtc),
  ]);

  const visitorUpdate = await env.DB.prepare(
    'UPDATE image_usage_visitor SET count = count + 1 WHERE day_utc = ? AND visitor_hash = ? AND count < ?',
  )
    .bind(dayUtc, visitorHash, DAILY_VISITOR_LIMIT)
    .run();

  if ((visitorUpdate.meta.changes ?? 0) === 0) {
    return jsonResponse(
      {
        ok: false,
        error: `You've reached your daily limit of ${DAILY_VISITOR_LIMIT} images. Limits reset at 00:00 UTC.`,
        limitType: 'visitor',
        limit: DAILY_VISITOR_LIMIT,
        resetsAt,
      },
      429,
    );
  }

  const siteUpdate = await env.DB.prepare(
    'UPDATE image_usage_daily SET count = count + 1 WHERE day_utc = ? AND count < ?',
  )
    .bind(dayUtc, DAILY_SITE_LIMIT)
    .run();

  if ((siteUpdate.meta.changes ?? 0) === 0) {
    await rollbackVisitorCount(env.DB, dayUtc, visitorHash);
    return jsonResponse(
      {
        ok: false,
        error: `Motion Studio has reached today's ${DAILY_SITE_LIMIT}-image community limit. Limits reset at 00:00 UTC.`,
        limitType: 'site',
        limit: DAILY_SITE_LIMIT,
        resetsAt,
      },
      429,
    );
  }

  const usageRow = await env.DB.prepare(
    'SELECT count FROM image_usage_visitor WHERE day_utc = ? AND visitor_hash = ?',
  )
    .bind(dayUtc, visitorHash)
    .first<{ count: number }>();

  const usedCount = usageRow?.count ?? DAILY_VISITOR_LIMIT;
  const remaining = Math.max(0, DAILY_VISITOR_LIMIT - usedCount);

  const preset = IMAGE_STYLE_MAP[body.style];
  const styledPrompt = `${prompt}. ${preset.promptSuffix}`;
  const generateImageBytes = deps.generateImageBytes ?? defaultGenerateImageBytes;

  let imageBytes: Uint8Array;
  try {
    imageBytes = await generateImageBytes(env, styledPrompt);
    if (!imageBytes || imageBytes.byteLength === 0) {
      throw new Error('Empty image output');
    }
  } catch {
    try {
      await rollbackUsageCounts(env.DB, dayUtc, visitorHash);
    } catch {
      // Avoid leaking internal errors or request data.
    }
    return jsonResponse(
      {
        ok: false,
        error:
          'Image generation failed. Your daily limit was not used — please try again.',
      },
      502,
    );
  }

  const mimeType = detectImageMime(imageBytes);
  const bodyCopy = new Uint8Array(imageBytes.byteLength);
  bodyCopy.set(imageBytes);

  return new Response(bodyCopy, {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Motion-Studio-Remaining': String(remaining),
      'X-Motion-Studio-Limit': String(DAILY_VISITOR_LIMIT),
      'X-Motion-Studio-Resets-At': resetsAt,
    },
  });
}
