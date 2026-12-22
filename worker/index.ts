import {
  handleImageRequest,
  jsonResponse,
  type WorkerEnv,
} from './imageHandler.ts';

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET') {
        return jsonResponse(
          { ok: false, error: 'Method not allowed' },
          405,
          { Allow: 'GET' },
        );
      }

      return jsonResponse(
        {
          ok: true,
          service: 'motion-studio',
          status: 'healthy',
          timestamp: new Date().toISOString(),
        },
        200,
      );
    }

    if (url.pathname === '/api/config') {
      if (request.method !== 'GET') {
        return jsonResponse(
          { ok: false, error: 'Method not allowed' },
          405,
          { Allow: 'GET' },
        );
      }

      return jsonResponse(
        {
          ok: true,
          turnstileSiteKey: env.TURNSTILE_SITE_KEY ?? '',
        },
        200,
      );
    }

    if (url.pathname === '/api/image') {
      return handleImageRequest(request, env);
    }

    return jsonResponse({ ok: false, error: 'Not found' }, 404);
  },
} satisfies ExportedHandler<WorkerEnv>;
