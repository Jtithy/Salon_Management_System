import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const userSchema = z.object({
  username: z.string().min(1).max(80),
  email: z.string().email().max(160),
  password_hash: z.string().min(1).max(255),
  role: z.enum(['admin', 'staff']).default('staff'),
  status: z.enum(['active', 'inactive']).default('active'),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT id, username, email, role, status, created_at FROM users ORDER BY created_at DESC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { username, email, password_hash, role, status } = userSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO users (username, email, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?)`
    ).run(username, email, password_hash, role || 'staff', status || 'active');

    const row = db.prepare(
      `SELECT id, username, email, role, status, created_at FROM users WHERE id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'User created successfully', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}