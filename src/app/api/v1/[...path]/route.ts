import { serverApiBase } from '@/lib/api';

// Same-origin proxy to the Go API. Only the public shop endpoints and product photos pass;
// staff routes are refused here so this site cannot be used to reach them.
const ALLOWED = [/^shop(\/|$)/, /^(product|partner)-images\/[0-9a-f-]+$/i];

export const dynamic = 'force-dynamic';

async function forward(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const joined = path.map(encodeURIComponent).join('/');
  if (!ALLOWED.some((re) => re.test(joined))) {
    return Response.json({ error: 'not found' }, { status: 404 });
  }
  const url = new URL(req.url);
  const target = `${serverApiBase()}/${joined}${url.search}`;

  const headers = new Headers();
  for (const name of ['authorization', 'content-type', 'accept']) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  const ip = req.headers.get('x-forwarded-for') ?? req.headers.get('x-real-ip');
  if (ip) headers.set('x-forwarded-for', ip);

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: 'no-store',
      redirect: 'manual',
    });
  } catch {
    return Response.json({ error: 'the shop service is not reachable right now' }, { status: 502 });
  }

  const out = new Headers();
  for (const name of ['content-type', 'cache-control', 'etag', 'last-modified']) {
    const v = upstream.headers.get(name);
    if (v) out.set(name, v);
  }
  return new Response(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: out });
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
