import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const serviceSchema = z.object({
  name: z.string().min(1).max(120),
  category: z.string().max(100).default('General'),
  duration: z.number().int().min(1).max(1440),
  price: z.number().min(0).max(99999999),
});

const SERVICE_SELECT = `
  SELECT id, name, category, duration_minutes, price, status
  FROM services
`;

export async function GET() {
  try {
    const rows = db.prepare(
      `${SERVICE_SELECT} WHERE status = ? ORDER BY name ASC, id ASC`
    ).all('active');

    const services = rows.map(row => ({
      id: row.id,
      name: row.name,
      category: row.category || 'General',
      duration: Number(row.duration_minutes),
      price: Number(row.price),
      status: row.status,
    }));

    return NextResponse.json({ data: services });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, category, duration, price } = serviceSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO services (name, category, description, duration_minutes, price)
       VALUES (?, ?, ?, ?, ?)`
    ).run(name, category, '', duration, price);

    const rows = db.prepare(`${SERVICE_SELECT} WHERE id = ? LIMIT 1`).all(result.lastInsertRowid);

    if (rows.length === 0) {
      throw new Error('Service was created but could not be retrieved');
    }

    const service = {
      id: rows[0].id,
      name: rows[0].name,
      category: rows[0].category || 'General',
      duration: Number(rows[0].duration_minutes),
      price: Number(rows[0].price),
      status: rows[0].status,
    };

    return NextResponse.json({ message: 'Service created successfully', data: service }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}