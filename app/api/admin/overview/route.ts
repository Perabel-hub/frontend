import { cookies } from 'next/headers';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store', Vary: 'Cookie' };
  const jar = await cookies();
  const refreshToken = jar.get('perabel-session')?.value;
  if (!refreshToken) return Response.json({ message: '로그인이 필요합니다.' }, { status: 401, headers });
  const base = (process.env.AUTH_API_URL || (process.env.NODE_ENV === 'production' ? 'https://api.perabel.xyz' : 'http://localhost:3001')).replace(/\/$/, '');
  try {
    const tokenResponse = await fetch(`${base}/auth/accessToken`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken }),
      cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (tokenResponse.status === 401) return Response.json({ message: '다시 로그인해 주세요.' }, { status: 401, headers });
    if (!tokenResponse.ok) throw new Error('Token unavailable');
    const token = await tokenResponse.json();
    if (typeof token.accessToken !== 'string' || !token.accessToken) throw new Error('Invalid token');
    const response = await fetch(`${base}/admin/overview`, {
      headers: { Authorization: `Bearer ${token.accessToken}` }, cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401 || response.status === 403) return Response.json({ message: response.status === 403 ? '관리자 권한이 필요합니다.' : '다시 로그인해 주세요.' }, { status: response.status, headers });
    if (!response.ok) throw new Error('Overview unavailable');
    return Response.json(await response.json(), { headers });
  } catch { return Response.json({ message: '운영 현황을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' }, { status: 502, headers }); }
}
