import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const updateSchema = z.object({
  customerId: z.number().int().positive().optional().nullable(),
  staffId: z.number().int().positive().optional().nullable(),
  appointmentAt: z.string().optional(),
  status: z.enum(['waiting', 'in_service', 'completed', 'cancelled']).optional(),
  notes: z.string().optional().nullable(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const appointmentId = Number(id);

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
      return NextResponse.json({ message: 'Invalid appointment ID' }, { status: 400 });
    }

    const row = db.prepare(
      `SELECT a.id, a.customer_id AS customerId, a.staff_id AS staffId, a.appointment_at AS appointmentAt,
              a.status, a.notes
       FROM appointments a WHERE a.id = ?`
    ).get(appointmentId);

    if (!row) return NextResponse.json({ message: 'Appointment not found' }, { status: 404 });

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
    const appointmentId = Number(id);

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
      return NextResponse.json({ message: 'Invalid appointment ID' }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const existing = db.prepare('SELECT id FROM appointments WHERE id = ?').get(appointmentId);
    if (!existing) return NextResponse.json({ message: 'Appointment not found' }, { status: 404 });

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.customerId !== undefined) { updates.push('customer_id = ?'); values.push(data.customerId); }
    if (data.staffId !== undefined) { updates.push('staff_id = ?'); values.push(data.staffId); }
    if (data.appointmentAt !== undefined) { updates.push('appointment_at = ?'); values.push(data.appointmentAt); }
    if (data.status !== undefined) { updates.push('status = ?'); values.push(data.status); }
    if (data.notes !== undefined) { updates.push('notes = ?'); values.push(data.notes); }

    if (updates.length > 0) {
      values.push(appointmentId);
      db.prepare(`UPDATE appointments SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const row = db.prepare(
      `SELECT a.id, a.customer_id AS customerId, a.staff_id AS staffId, a.appointment_at AS appointmentAt,
              a.status, a.notes
       FROM appointments a WHERE a.id = ?`
    ).get(appointmentId);

    return NextResponse.json({ message: 'Appointment updated', data: row });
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
    const appointmentId = Number(id);

    if (!Number.isSafeInteger(appointmentId) || appointmentId <= 0) {
      return NextResponse.json({ message: 'Invalid appointment ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM appointments WHERE id = ?').run(appointmentId);
    if (result.changes === 0) return NextResponse.json({ message: 'Appointment not found' }, { status: 404 });

    return NextResponse.json({ message: 'Appointment deleted' });
  } catch (error) {
    return handleApiError(error);
  }
}