import type { Config, Context } from '@netlify/functions';

export default async function handler(_req: Request, context: Context): Promise<Response> {
  const asset = context.params.asset ?? '';
  if (!/^[A-Za-z0-9_.-]+\.(png|webp|jpg|jpeg)$/i.test(asset)) {
    return Response.json({ error: 'Invalid asset filename.' }, { status: 400 });
  }

  const sources = [
    `https://enka.network/ui/${asset}`,
    `https://gi.yatta.moe/assets/UI/${asset}`,
  ];

  for (const url of sources) {
    try {
      const upstream = await fetch(url, {
        headers: { 'User-Agent': 'GenshinFlex/1.0' },
      });
      if (!upstream.ok) continue;

      const bytes = await upstream.arrayBuffer();
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': upstream.headers.get('Content-Type') ?? 'image/png',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    } catch {
      // Try next upstream CDN
    }
  }

  return new Response('Asset not found', { status: 404 });
}

export const config: Config = {
  path: '/api/ui/:asset',
};
