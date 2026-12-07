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

export async function GET() {
  try {
    const customers = db.prepare(`
      SELECT
        c.id,
        c.full_name AS name,
        c.phone,
        c.visit_count AS visits,
        COALESCE(SUM(i.total), 0) AS spend,
        MAX(i.created_at) AS lastTs
      FROM customers c
      LEFT JOIN invoices i ON i.customer_id = c.id
      GROUP BY c.id, c.full_name, c.phone, c.visit_count, c.created_at
      ORDER BY c.created_at DESC
    `).all();

    return NextResponse.json({ data: customers });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, phone, email, notes } = customerSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO customers (full_name, phone, email, notes)
       VALUES (?, ?, ?, ?)`
    ).run(name, phone, email || null, notes || null);

    const customer = db.prepare(
      `SELECT id, full_name AS name, phone, visit_count AS visits, 0 AS spend, NULL AS lastTs
       FROM customers WHERE id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Customer created successfully', data: customer }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}