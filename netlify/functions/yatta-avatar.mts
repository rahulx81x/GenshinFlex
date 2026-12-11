import type { Config, Context } from '@netlify/functions';

export default async function handler(_req: Request, context: Context): Promise<Response> {
  const id = context.params.id ?? '';
  if (!/^\d{6,10}$/.test(id)) {
    return Response.json({ error: 'Invalid avatar ID.' }, { status: 400 });
  }

  try {
    const upstream = await fetch(`https://gi.yatta.moe/api/v2/en/avatar/${id}`, {
      headers: { 'User-Agent': 'GenshinFlex/1.0' },
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch {
    return Response.json({ error: 'Unable to reach Yatta API.' }, { status: 502 });
  }
}

export const config: Config = {
  path: '/api/yatta-avatar/:id',
};
