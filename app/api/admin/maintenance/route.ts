import { cookies } from 'next/headers';

export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Cookie' };
  // Mutating an authenticated session requires a same-origin JSON request.
  const fetchSite = request.headers.get('sec-fetch-site');
  const url = new URL(request.url);
  const host = request.headers.get('host') || url.host;
  const local = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host) ? new URL(`${url.protocol}//${host}`).origin : undefined;
  const expectedOrigin = local || new URL(process.env.APP_ORIGIN || request.url).origin;
  if (request.headers.get('origin') !== expectedOrigin || (fetchSite && fetchSite !== 'same-origin') || !request.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({ message: 'Forbidden request' }, { status: 403, headers });
  let body: { locked?: unknown };
  try { body = await request.json(); } catch { return Response.json({ message: 'Invalid JSON' }, { status: 400, headers }); }
  if (typeof body?.locked !== 'boolean') return Response.json({ message: 'Invalid lock state' }, { status: 400, headers });
  const jar = await cookies();
  const refreshToken = jar.get('perabel-session')?.value;
  if (!refreshToken) return Response.json({ message: '로그인이 필요합니다.' }, { status: 401, headers });
  const base = (process.env.AUTH_API_URL || (process.env.NODE_ENV === 'production' ? 'https://api.perabel.net' : 'http://localhost:3001')).replace(/\/$/, '');
  try {
    const tokenResponse = await fetch(`${base}/auth/accessToken`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }),
      cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (tokenResponse.status === 401) return Response.json({ message: '다시 로그인해 주세요.' }, { status: 401, headers });
    if (!tokenResponse.ok) throw new Error('Token unavailable');
    const token = await tokenResponse.json();
    if (typeof token.accessToken !== 'string' || !token.accessToken) throw new Error('Invalid token');
    const response = await fetch(`${base}/admin/maintenance`, {
      method: 'POST', body: JSON.stringify({ locked: body.locked }),
      headers: { Authorization: `Bearer ${token.accessToken}`, 'Content-Type': 'application/json' }, cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401 || response.status === 403) return Response.json({ message: response.status === 403 ? '관리자 권한이 필요합니다.' : '다시 로그인해 주세요.' }, { status: response.status, headers });
    if (!response.ok) throw new Error('Overview unavailable');
    return Response.json(await response.json(), { headers });
  } catch { return Response.json({ message: '운영 현황을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 502, headers }); }
}
