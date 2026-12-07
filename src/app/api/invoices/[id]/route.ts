import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const updateSchema = z.object({
  paidAmount: z.number().min(0).optional(),
  status: z.enum(['paid', 'partial', 'due', 'void']).optional(),
  paymentMethod: z.enum(['cash', 'bkash', 'nagad', 'card']).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const invoiceId = Number(id);

    if (!Number.isSafeInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json({ message: 'Invalid invoice ID' }, { status: 400 });
    }

    const row = db.prepare(
      `SELECT i.id, i.invoice_number AS invoiceNumber, i.customer_id AS customerId, i.staff_id AS staffId,
              i.subtotal, i.discount, i.total, i.paid_amount AS paid, i.payment_method AS method,
              i.status, i.created_at
       FROM invoices i WHERE i.id = ?`
    ).get(invoiceId);

    if (!row) return NextResponse.json({ message: 'Invoice not found' }, { status: 404 });

    return NextResponse.json({ data: row });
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
    const invoiceId = Number(id);

    if (!Number.isSafeInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json({ message: 'Invalid invoice ID' }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const existing = db.prepare('SELECT id FROM invoices WHERE id = ?').get(invoiceId);
    if (!existing) return NextResponse.json({ message: 'Invoice not found' }, { status: 404 });

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.paidAmount !== undefined) { updates.push('paid_amount = ?'); values.push(data.paidAmount); }
    if (data.status !== undefined) { updates.push('status = ?'); values.push(data.status); }
    if (data.paymentMethod !== undefined) { updates.push('payment_method = ?'); values.push(data.paymentMethod); }

    if (updates.length > 0) {
      values.push(invoiceId);
      db.prepare(`UPDATE invoices SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const row = db.prepare(
      `SELECT i.id, i.invoice_number AS invoiceNumber, i.customer_id AS customerId, i.staff_id AS staffId,
              i.subtotal, i.discount, i.total, i.paid_amount AS paid, i.payment_method AS method,
              i.status, i.created_at
       FROM invoices i WHERE i.id = ?`
    ).get(invoiceId);

    return NextResponse.json({ message: 'Invoice updated successfully', data: row });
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
    const invoiceId = Number(id);

    if (!Number.isSafeInteger(invoiceId) || invoiceId <= 0) {
      return NextResponse.json({ message: 'Invalid invoice ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM invoices WHERE id = ?').run(invoiceId);
    if (result.changes === 0) return NextResponse.json({ message: 'Invoice not found' }, { status: 404 });

    return NextResponse.json({ message: 'Invoice deleted' });
  } catch (error) {
    return handleApiError(error);
  }
}