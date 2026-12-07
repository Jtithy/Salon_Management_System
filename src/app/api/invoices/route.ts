import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const invoiceSchema = z.object({
  invoiceNumber: z.string().min(1).max(40),
  customerId: z.number().int().positive().optional().nullable(),
  staffId: z.number().int().positive().optional().nullable(),
  subtotal: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  total: z.number().min(0),
  paidAmount: z.number().min(0).default(0),
  paymentMethod: z.enum(['cash', 'bkash', 'nagad', 'card']).default('cash'),
  status: z.enum(['paid', 'partial', 'due', 'void']).default('paid'),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT i.id, i.invoice_number AS invoiceNumber, i.customer_id AS customerId, i.staff_id AS staffId,
              i.subtotal, i.discount, i.total, i.paid_amount AS paid, i.payment_method AS method,
              i.status, i.created_at
       FROM invoices i
       ORDER BY i.created_at DESC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { invoiceNumber, customerId, staffId, subtotal, discount, total, paidAmount, paymentMethod, status } = invoiceSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO invoices (invoice_number, customer_id, staff_id, subtotal, discount, total,
                             paid_amount, payment_method, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(invoiceNumber, customerId || null, staffId || null, subtotal, discount, total, paidAmount, paymentMethod, status);

    const row = db.prepare(
      `SELECT i.id, i.invoice_number AS invoiceNumber, i.customer_id AS customerId, i.staff_id AS staffId,
              i.subtotal, i.discount, i.total, i.paid_amount AS paid, i.payment_method AS method,
              i.status, i.created_at
       FROM invoices i WHERE i.id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Invoice created successfully', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}