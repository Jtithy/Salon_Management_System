import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

const SECRET = process.env.AUTH_SECRET || 'dev-secret-change-in-production';

function verifyToken(token: string): { email: string; exp: number } | null {
  try {
    const [payloadB64] = token.split('.');
    const payload = JSON.parse(atob(payloadB64));
    if (payload.exp < Date.now()) return null;
    return { email: payload.email, exp: payload.exp };
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('gd03.token')?.value;
  const isAuthenticated = token ? verifyToken(token) !== null : false;
  
  if (isAuthenticated) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }
}