import { AdminDashboard } from '@/features/admin/admin-dashboard';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function AdminPage() {
  const jar = await cookies();
  const refreshToken = jar.get('perabel-session')?.value;
  if (!refreshToken) redirect('/login?next=%2Fadmin');

  // Check the live server session; client state never grants admin access.
  const base = (process.env.AUTH_API_URL || (process.env.NODE_ENV === 'production'
    ? 'https://api.perabel.xyz' : 'http://localhost:3001')).replace(/\/$/, '');
  const response = await fetch(`${base}/auth/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 401) redirect('/login?next=%2Fadmin');
  if (!response.ok) throw new Error('관리자 권한을 확인하지 못했습니다.');

  const session = await response.json();
  if (session?.authenticated !== true || typeof session.userId !== 'string' || !session.userId) {
    redirect('/login?next=%2Fadmin');
  }
  if (session.isAdmin !== true) redirect('/');

  return <AdminDashboard />;
}
