const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
} as const;

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      if (request.method !== 'GET') {
        return new Response(
          JSON.stringify({ ok: false, error: 'Method not allowed' }),
          {
            status: 405,
            headers: {
              ...JSON_HEADERS,
              Allow: 'GET',
            },
          },
        );
      }

      return new Response(
        JSON.stringify({
          ok: true,
          service: 'motion-studio',
          status: 'healthy',
          timestamp: new Date().toISOString(),
        }),
        {
          status: 200,
          headers: JSON_HEADERS,
        },
      );
    }

    if (url.pathname.startsWith('/api/')) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Not found' }),
        {
          status: 404,
          headers: JSON_HEADERS,
        },
      );
    }

    return new Response(
      JSON.stringify({ ok: false, error: 'Not found' }),
      {
        status: 404,
        headers: JSON_HEADERS,
      },
    );
  },
} satisfies ExportedHandler;
