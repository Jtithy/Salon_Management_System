import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const staffSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().max(25).optional().nullable(),
  role: z.string().min(1).max(80).default('Barber'),
  commission: z.number().min(0).default(0),
  status: z.enum(['active', 'inactive']).default('active'),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT id, full_name AS name, phone, role, commission_rate AS commission, status, created_at
       FROM staff
       ORDER BY created_at DESC, id ASC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, phone, role, commission, status } = staffSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO staff (full_name, phone, role, commission_rate, status)
       VALUES (?, ?, ?, ?, ?)`
    ).run(name, phone || null, role, commission, status);

    const row = db.prepare(
      `SELECT id, full_name AS name, phone, role, commission_rate AS commission, status, created_at
       FROM staff WHERE id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Staff created successfully', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}