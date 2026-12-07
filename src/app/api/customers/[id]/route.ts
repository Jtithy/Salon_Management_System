import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const customerSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().min(10).max(25),
  email: z.string().email().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, phone, email, notes } = customerSchema.parse(body);

    const result = db.prepare(
      `UPDATE customers SET full_name = ?, phone = ?, email = ?, notes = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(name, phone, email || null, notes || null, id);

    if (result.changes === 0) {
      return NextResponse.json({ message: 'Customer not found' }, { status: 404 });
    }

    const customer = db.prepare(
      `SELECT id, full_name AS name, phone, visit_count AS visits, 0 AS spend, NULL AS lastTs
       FROM customers WHERE id = ?`
    ).get(id);

    return NextResponse.json({ message: 'Customer updated successfully', data: customer });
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

    const result = db.prepare(`DELETE FROM customers WHERE id = ?`).run(id);

    if (result.changes === 0) {
      return NextResponse.json({ message: 'Customer not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}