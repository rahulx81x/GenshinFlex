import type { Config, Context } from '@netlify/functions';

const ALLOWED_FILES = new Set(['characters.json', 'loc.json']);

export default async function handler(_req: Request, context: Context): Promise<Response> {
  const file = context.params.file ?? '';
  if (!ALLOWED_FILES.has(file)) {
    return Response.json({ error: 'Invalid store file.' }, { status: 400 });
  }

  const sources = [
    `https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/${file}`,
    `https://cdn.jsdelivr.net/gh/EnkaNetwork/API-docs@master/store/${file}`,
  ];

  for (const url of sources) {
    try {
      const upstream = await fetch(url, {
        headers: { 'User-Agent': 'GenshinFlex/1.0' },
      });
      if (!upstream.ok) continue;

      const body = await upstream.text();
      if (file === 'loc.json') {
        try {
          const parsed = JSON.parse(body) as Record<string, Record<string, string>>;
          return Response.json(
            { en: parsed.en ?? {} },
            {
              status: 200,
              headers: {
                'Cache-Control': 'public, max-age=3600',
              },
            }
          );
        } catch {
          // Fall back to raw text if parsing fails
        }
      }

      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    } catch {
      // Try next upstream source
    }
  }

  return Response.json({ error: `Failed to fetch ${file}` }, { status: 502 });
}

export const config: Config = {
  path: '/api/store/:file',
};
