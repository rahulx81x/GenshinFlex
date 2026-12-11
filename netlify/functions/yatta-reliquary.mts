import type { Config, Context } from '@netlify/functions';

export default async function handler(_req: Request, context: Context): Promise<Response> {
  const id = context.params.id ?? '';
  if (!/^\d{4,8}$/.test(id)) {
    return Response.json({ error: 'Invalid reliquary set ID.' }, { status: 400 });
  }

  try {
    const upstream = await fetch(`https://gi.yatta.moe/api/v2/en/reliquary/${id}`, {
      headers: { 'User-Agent': 'GenshinFlex/1.0' },
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return Response.json({ error: 'Unable to reach Yatta API.' }, { status: 502 });
  }
}

export const config: Config = {
  path: '/api/yatta-reliquary/:id',
};
