import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  phone: z.string().max(25).optional().nullable(),
  role: z.string().min(1).max(80).optional(),
  commission: z.number().min(0).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const staffId = Number(id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return NextResponse.json({ message: 'Invalid staff ID' }, { status: 400 });
    }

    const row = db.prepare(
      `SELECT id, full_name AS name, phone, role, commission_rate AS commission, status, created_at
       FROM staff WHERE id = ?`
    ).get(staffId);

    if (!row) {
      return NextResponse.json({ message: 'Staff not found' }, { status: 404 });
    }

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
    const staffId = Number(id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return NextResponse.json({ message: 'Invalid staff ID' }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const existing = db.prepare('SELECT id FROM staff WHERE id = ?').get(staffId);
    if (!existing) return NextResponse.json({ message: 'Staff not found' }, { status: 404 });

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) { updates.push('full_name = ?'); values.push(data.name); }
    if (data.phone !== undefined) { updates.push('phone = ?'); values.push(data.phone); }
    if (data.role !== undefined) { updates.push('role = ?'); values.push(data.role); }
    if (data.commission !== undefined) { updates.push('commission_rate = ?'); values.push(data.commission); }
    if (data.status !== undefined) { updates.push('status = ?'); values.push(data.status); }

    if (updates.length > 0) {
      values.push(staffId);
      db.prepare(`UPDATE staff SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const row = db.prepare(
      `SELECT id, full_name AS name, phone, role, commission_rate AS commission, status, created_at
       FROM staff WHERE id = ?`
    ).get(staffId);

    return NextResponse.json({ message: 'Staff updated successfully', data: row });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const staffId = Number(id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return NextResponse.json({ message: 'Invalid staff ID' }, { status: 400 });
    }

    const existing = db.prepare('SELECT id, status FROM staff WHERE id = ?').get(staffId);
    if (!existing) return NextResponse.json({ message: 'Staff not found' }, { status: 404 });

    const newStatus = existing.status === 'active' ? 'inactive' : 'active';
    db.prepare('UPDATE staff SET status = ? WHERE id = ?').run(newStatus, staffId);

    const row = db.prepare('SELECT id, status FROM staff WHERE id = ?').get(staffId);
    return NextResponse.json({ message: `Staff ${newStatus}.`, data: row });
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
    const staffId = Number(id);

    if (!Number.isSafeInteger(staffId) || staffId <= 0) {
      return NextResponse.json({ message: 'Invalid staff ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM staff WHERE id = ?').run(staffId);
    if (result.changes === 0) return NextResponse.json({ message: 'Staff not found' }, { status: 404 });

    return NextResponse.json({ message: 'Staff deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}