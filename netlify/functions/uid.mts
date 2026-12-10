import type { Config, Context } from '@netlify/functions';

export default async function handler(_req: Request, context: Context): Promise<Response> {
  const uid = context.params.uid ?? '';
  if (!/^\d{9,10}$/.test(uid)) {
    return Response.json({ error: 'Invalid Genshin Impact UID format.' }, { status: 400 });
  }

  const upstream = await fetch(`https://enka.network/api/uid/${uid}/`, {
    headers: { 'User-Agent': 'GenshinFlex/1.0' },
  });

  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json',
      'Cache-Control': 'public, max-age=30',
    },
  });
}

export const config: Config = {
  path: '/api/uid/:uid',
};
