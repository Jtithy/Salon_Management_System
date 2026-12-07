import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const statusSchema = z.object({
  status: z.enum(['waiting', 'in_service', 'completed', 'cancelled']),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const queueId = Number(id);

    if (!Number.isSafeInteger(queueId) || queueId <= 0) {
      return NextResponse.json({ message: 'Invalid queue ID' }, { status: 400 });
    }

    const body = await request.json();
    const { status } = statusSchema.parse(body);

    const existing = db.prepare('SELECT id FROM queue WHERE id = ?').get(queueId);
    if (!existing) return NextResponse.json({ message: 'Queue entry not found' }, { status: 404 });

    db.prepare('UPDATE queue SET status = ? WHERE id = ?').run(status, queueId);

    const row = db.prepare('SELECT id, status FROM queue WHERE id = ?').get(queueId);
    return NextResponse.json({ message: 'Status updated', data: row });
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
    const queueId = Number(id);

    if (!Number.isSafeInteger(queueId) || queueId <= 0) {
      return NextResponse.json({ message: 'Invalid queue ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM queue WHERE id = ?').run(queueId);
    if (result.changes === 0) return NextResponse.json({ message: 'Queue entry not found' }, { status: 404 });

    return NextResponse.json({ message: 'Queue entry deleted' });
  } catch (error) {
    return handleApiError(error);
  }
}