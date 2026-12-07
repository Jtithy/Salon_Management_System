import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const SERVICE_SELECT = `
  SELECT id, name, category, duration_minutes, price, status
  FROM services
`;

const updateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: z.string().max(100).optional(),
  duration: z.number().int().min(1).max(1440).optional(),
  price: z.number().min(0).max(99999999).optional(),
});

const priceSchema = z.object({
  price: z.number().min(0).max(99999999),
});

function mapService(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    category: row.category || 'General',
    duration: Number(row.duration_minutes),
    price: Number(row.price),
    status: row.status,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const serviceId = Number(id);

    if (!Number.isSafeInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ message: 'Invalid service ID' }, { status: 400 });
    }

    const rows = db.prepare(
      `${SERVICE_SELECT} WHERE id = ? AND status = ? LIMIT 1`
    ).all(serviceId, 'active');

    if (rows.length === 0) {
      return NextResponse.json({ message: 'Service not found' }, { status: 404 });
    }

    return NextResponse.json({ data: mapService(rows[0]) });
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
    const serviceId = Number(id);

    if (!Number.isSafeInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ message: 'Invalid service ID' }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const existing = db.prepare(
      `SELECT id FROM services WHERE id = ? AND status = ? LIMIT 1`
    ).get(serviceId, 'active');

    if (!existing) {
      return NextResponse.json({ message: 'Active service not found' }, { status: 404 });
    }

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) { updates.push('name = ?'); values.push(data.name); }
    if (data.category !== undefined) { updates.push('category = ?'); values.push(data.category); }
    if (data.duration !== undefined) { updates.push('duration_minutes = ?'); values.push(data.duration); }
    if (data.price !== undefined) { updates.push('price = ?'); values.push(data.price); }

    if (updates.length > 0) {
      values.push(serviceId, 'active');
      db.prepare(`UPDATE services SET ${updates.join(', ')} WHERE id = ? AND status = ?`).run(...values);
    }

    const rows = db.prepare(`${SERVICE_SELECT} WHERE id = ? LIMIT 1`).all(serviceId);

    return NextResponse.json({ message: 'Service updated successfully', data: mapService(rows[0]) });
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
    const serviceId = Number(id);

    if (!Number.isSafeInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ message: 'Invalid service ID' }, { status: 400 });
    }

    const body = await request.json();
    const { price } = priceSchema.parse(body);

    const result = db.prepare(
      `UPDATE services SET price = ? WHERE id = ? AND status = ?`
    ).run(price, serviceId, 'active');

    if (result.changes === 0) {
      const existing = db.prepare('SELECT id, status FROM services WHERE id = ? LIMIT 1').get(serviceId);
      if (!existing || existing.status !== 'active') {
        return NextResponse.json({ message: 'Active service not found' }, { status: 404 });
      }
    }

    const rows = db.prepare(`${SERVICE_SELECT} WHERE id = ? LIMIT 1`).all(serviceId);

    return NextResponse.json({ message: 'Service price updated successfully', data: mapService(rows[0]) });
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
    const serviceId = Number(id);

    if (!Number.isSafeInteger(serviceId) || serviceId <= 0) {
      return NextResponse.json({ message: 'Invalid service ID' }, { status: 400 });
    }

    const result = db.prepare(
      `UPDATE services SET status = ? WHERE id = ? AND status = ?`
    ).run('inactive', serviceId, 'active');

    if (result.changes === 0) {
      const existing = db.prepare('SELECT id, status FROM services WHERE id = ? LIMIT 1').get(serviceId);
      if (!existing) {
        return NextResponse.json({ message: 'Service not found' }, { status: 404 });
      }
      if (existing.status === 'inactive') {
        return NextResponse.json({ message: 'Service is already inactive' });
      }
    }

    return NextResponse.json({ message: 'Service deactivated successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}