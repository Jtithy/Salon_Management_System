import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const statusSchema = z.object({
  status: z.enum(['booked', 'checked_in', 'cancelled', 'completed']),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json({ message: 'Invalid booking ID' }, { status: 400 });
    }

    const body = await request.json();
    const { status } = statusSchema.parse(body);

    const existing = db.prepare('SELECT id FROM appointments WHERE id = ?').get(bookingId);
    if (!existing) return NextResponse.json({ message: 'Booking not found' }, { status: 404 });

    db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, bookingId);

    const row = db.prepare('SELECT id, status FROM appointments WHERE id = ?').get(bookingId);
    return NextResponse.json({ message: 'Booking status updated', data: row });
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
    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json({ message: 'Invalid booking ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM appointments WHERE id = ?').run(bookingId);
    if (result.changes === 0) return NextResponse.json({ message: 'Booking not found' }, { status: 404 });

    return NextResponse.json({ message: 'Booking deleted' });
  } catch (error) {
    return handleApiError(error);
  }
}