import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import { db } from '@/lib/db';

const SECRET = process.env.AUTH_SECRET || 'dev-secret-change-in-production';

function generateToken(email: string): string {
  const payload = {
    email,
    iat: Date.now(),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7 days
  };
  return btoa(JSON.stringify(payload)) + '.' + btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
}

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

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    
    // Look up user in database
    const user = db.prepare(
      `SELECT id, email, password_hash, role FROM users WHERE email = ?`
    ).get(email) as { id: number; email: string; password_hash: string; role: string } | undefined;
    
    if (!user) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }
    
    // Verify password hash
    const isValid = await bcrypt.compare(password, user.password_hash);
    
    if (!isValid) {
      return NextResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
    }
    
    const token = generateToken(user.email);
    const response = NextResponse.json({ 
      success: true, 
      user: { email: user.email, role: user.role } 
    });
    response.cookies.set('gd03.token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });
    return response;
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid request' }, { status: 400 });
  }
}

export { verifyToken };