import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const itemSchema = z.object({
  invoiceId: z.number().int().positive(),
  serviceId: z.number().int().positive().optional().nullable(),
  itemName: z.string().min(1).max(150),
  quantity: z.number().min(0.01).default(1),
  unitPrice: z.number().min(0).default(0),
  lineTotal: z.number().min(0).default(0),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const invoiceId = searchParams.get('invoice_id');

    let rows;
    if (invoiceId) {
      rows = db.prepare(
        `SELECT ii.id, ii.invoice_id AS invoiceId, ii.service_id AS serviceId, ii.item_name AS itemName,
                ii.quantity, ii.unit_price AS unitPrice, ii.line_total AS lineTotal
         FROM invoice_items ii
         WHERE ii.invoice_id = ?
         ORDER BY ii.id ASC`
      ).all(Number(invoiceId));
    } else {
      rows = db.prepare(
        `SELECT ii.id, ii.invoice_id AS invoiceId, ii.service_id AS serviceId, ii.item_name AS itemName,
                ii.quantity, ii.unit_price AS unitPrice, ii.line_total AS lineTotal
         FROM invoice_items ii
         ORDER BY ii.id ASC`
      ).all();
    }

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { invoiceId, serviceId, itemName, quantity, unitPrice, lineTotal } = itemSchema.parse(body);

    const result = db.prepare(
      `INSERT INTO invoice_items (invoice_id, service_id, item_name, quantity, unit_price, line_total)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(invoiceId, serviceId || null, itemName, quantity, unitPrice, lineTotal);

    const row = db.prepare(
      `SELECT ii.id, ii.invoice_id AS invoiceId, ii.service_id AS serviceId, ii.item_name AS itemName,
              ii.quantity, ii.unit_price AS unitPrice, ii.line_total AS lineTotal
       FROM invoice_items ii WHERE ii.id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Item added', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}