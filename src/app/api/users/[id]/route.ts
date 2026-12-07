import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const updateSchema = z.object({
  username: z.string().min(1).max(80).optional(),
  email: z.string().email().max(160).optional(),
  role: z.enum(['admin', 'staff']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = Number(id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return NextResponse.json({ message: 'Invalid user ID' }, { status: 400 });
    }

    const row = db.prepare(
      `SELECT id, username, email, role, status, created_at FROM users WHERE id = ?`
    ).get(userId);

    if (!row) return NextResponse.json({ message: 'User not found' }, { status: 404 });

    return NextResponse.json({ data: row });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = Number(id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return NextResponse.json({ message: 'Invalid user ID' }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
    if (!existing) return NextResponse.json({ message: 'User not found' }, { status: 404 });

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.username !== undefined) { updates.push('username = ?'); values.push(data.username); }
    if (data.email !== undefined) { updates.push('email = ?'); values.push(data.email); }
    if (data.role !== undefined) { updates.push('role = ?'); values.push(data.role); }
    if (data.status !== undefined) { updates.push('status = ?'); values.push(data.status); }

    if (updates.length > 0) {
      values.push(userId);
      db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const row = db.prepare(
      `SELECT id, username, email, role, status, created_at FROM users WHERE id = ?`
    ).get(userId);

    return NextResponse.json({ message: 'User updated successfully', data: row });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = Number(id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return NextResponse.json({ message: 'Invalid user ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    if (result.changes === 0) return NextResponse.json({ message: 'User not found' }, { status: 404 });

    return NextResponse.json({ message: 'User deleted' });
  } catch (error) {
    return handleApiError(error);
  }
}