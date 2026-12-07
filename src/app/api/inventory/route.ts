import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const inventorySchema = z.object({
  name: z.string().min(1).max(150),
  category: z.string().max(100).optional(),
  stock: z.number().min(0).default(0),
  minimum: z.number().min(0).default(5),
  sku: z.string().max(60).optional().nullable(),
  unit: z.string().max(30).default('piece'),
  cost_price: z.number().min(0).default(0),
});

export async function GET() {
  try {
    const rows = db.prepare(
      `SELECT id, product_name AS name, sku, quantity, unit, low_stock_threshold AS minimum, cost_price, updated_at
       FROM inventory
       ORDER BY product_name ASC`
    ).all();

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, category, stock, minimum, sku, unit, cost_price } = inventorySchema.parse(body);

    const result = db.prepare(
      `INSERT INTO inventory (product_name, sku, quantity, unit, low_stock_threshold, cost_price)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(name, sku || null, stock, unit, minimum, cost_price);

    const row = db.prepare(
      `SELECT id, product_name AS name, sku, quantity, unit, low_stock_threshold AS minimum, cost_price, updated_at
       FROM inventory WHERE id = ?`
    ).get(result.lastInsertRowid);

    return NextResponse.json({ message: 'Product created successfully', data: row }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}