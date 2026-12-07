import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const appointmentSchema = z.object({
  customerId: z.number().int().positive(),
  staffId: z.number().int().positive().optional().nullable(),
  appointmentAt: z.string(),
  status: z.enum(['waiting', 'in_service', 'completed', 'cancelled']).default('waiting'),
  notes: z.string().optional().nullable(),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT a.id, a.customer_id AS customerId, a.staff_id AS staffId, a.appointment_at AS appointmentAt,
              a.status, a.notes, a.created_at
       FROM appointments a
       ORDER BY a.appointment_at ASC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, staffId, appointmentAt, status, notes } = appointmentSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO appointments (customer_id, staff_id, appointment_at, status, notes)
       VALUES (?, ?, ?, ?, ?)`
    ).run(customerId, staffId || null, appointmentAt, status || 'waiting', notes || null);

    const row = db.prepare(
      `SELECT a.id, a.customer_id AS customerId, a.staff_id AS staffId, a.appointment_at AS appointmentAt,
              a.status, a.notes
       FROM appointments a WHERE a.id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Appointment created', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}