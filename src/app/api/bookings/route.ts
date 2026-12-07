import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const bookingSchema = z.object({
  customerId: z.number().int().positive(),
  serviceId: z.number().int().positive(),
  staffId: z.number().int().positive().optional().nullable(),
  time: z.string(),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT b.id, b.customer_id AS customerId, b.service_id AS serviceId, b.staff_id AS staffId,
              b.appointment_at AS time, b.status, b.created_at
       FROM appointments b
       ORDER BY b.appointment_at ASC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, serviceId, staffId, time } = bookingSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO appointments (customer_id, service_id, staff_id, appointment_at, status)
       VALUES (?, ?, ?, ?, 'booked')`
    ).run(customerId, serviceId, staffId || null, time);

    const row = db.prepare(
      `SELECT b.id, b.customer_id AS customerId, b.service_id AS serviceId, b.staff_id AS staffId,
              b.appointment_at AS time, b.status
       FROM appointments b WHERE b.id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Booking saved', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}