import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const queueSchema = z.object({
  customerId: z.number().int().positive(),
  serviceId: z.number().int().positive(),
  staffId: z.number().int().positive().optional().nullable(),
  status: z.enum(['waiting', 'in_service', 'completed', 'cancelled']).default('waiting'),
});

const walkinSchema = z.object({
  name: z.string().min(1).max(120),
  phone: z.string().min(10).max(25),
  serviceId: z.number().int().positive(),
  staffId: z.number().int().positive().optional().nullable(),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT q.id, q.token, q.customer_id AS customerId, q.service_id AS serviceId, q.staff_id AS staffId,
              q.arrival, q.status, q.created_at
       FROM queue q
       ORDER BY q.created_at ASC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Check if it's a walk-in (has name/phone) or existing customer
    if ('name' in body && 'phone' in body) {
      // Walk-in: create or find customer, then add to queue
      const { name, phone, serviceId, staffId } = walkinSchema.parse(body);
      
      // Find existing customer by phone or create new
      let customer = db.prepare(`SELECT id FROM customers WHERE phone = ?`).get(phone) as { id: number } | undefined;
      
      if (!customer) {
        const result = db.prepare(
          `INSERT INTO customers (full_name, phone, visit_count) VALUES (?, ?, 0)`
        ).run(name, phone);
        customer = { id: result.lastInsertRowid };
      }
      
      const customerId = customer.id;
      
      // Generate next token number
      const maxToken = db.prepare(`SELECT MAX(token) as max FROM queue`).get() as { max: number | null };
      const nextToken = (maxToken?.max || 0) + 1;

      const result = db.prepare(
        `INSERT INTO queue (token, customer_id, service_id, staff_id, status, arrival)
         VALUES (?, ?, ?, ?, ?, datetime('now'))`
      ).run(nextToken, customerId, serviceId, staffId || null, 'waiting');

      const row = db.prepare(
        `SELECT q.id, q.token, q.customer_id AS customerId, q.service_id AS serviceId, q.staff_id AS staffId,
                q.arrival, q.status
         FROM queue q WHERE q.id = ?`
      ).get(result.lastInsertRowid);

      return NextResponse.json({ message: 'Added to queue', data: row }, { status: 201 });
    } else {
      // Existing customer
      const { customerId, serviceId, staffId, status } = queueSchema.parse(body);

      const maxToken = db.prepare(`SELECT MAX(token) as max FROM queue`).get() as { max: number | null };
      const nextToken = (maxToken?.max || 0) + 1;

      const result = db.prepare(
        `INSERT INTO queue (token, customer_id, service_id, staff_id, status, arrival)
         VALUES (?, ?, ?, ?, ?, datetime('now'))`
      ).run(nextToken, customerId, serviceId, staffId || null, status);

      const row = db.prepare(
        `SELECT q.id, q.token, q.customer_id AS customerId, q.service_id AS serviceId, q.staff_id AS staffId,
                q.arrival, q.status
         FROM queue q WHERE q.id = ?`
      ).get(result.lastInsertRowid);

      return NextResponse.json({ message: 'Added to queue', data: row }, { status: 201 });
    }
  } catch (error) {
    return handleApiError(error);
  }
}