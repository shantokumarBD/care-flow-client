import { cookies } from 'next/headers';
import { AuthUser } from './types';

export async function getServerUser(): Promise<AuthUser | null> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get('careflow_token')?.value;
  if (!token) return null;

  try {
    const res = await fetch(`${backendUrl}/api/auth/me`, {
      headers: { Cookie: `careflow_token=${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const json = (await res.json()) as { success?: boolean; data?: { user?: AuthUser } };
    return json.data?.user ?? null;
  } catch {
    return null;
  }
}