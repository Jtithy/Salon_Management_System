import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { z } from 'zod';

const updateSchema = z.object({
  name: z.string().min(1).max(150).optional(),
  sku: z.string().max(60).optional().nullable(),
  stock: z.number().min(0).optional(),
  unit: z.string().max(30).optional(),
  minimum: z.number().min(0).optional(),
  cost_price: z.number().min(0).optional(),
});

const restockSchema = z.object({
  quantity: z.number().min(1),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const itemId = Number(id);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ message: 'Invalid product ID' }, { status: 400 });
    }

    const row = db.prepare(
      `SELECT id, product_name AS name, sku, quantity, unit, low_stock_threshold AS minimum, cost_price, updated_at
       FROM inventory WHERE id = ?`
    ).get(itemId);

    if (!row) return NextResponse.json({ message: 'Product not found' }, { status: 404 });

    return NextResponse.json({ data: row });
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
    const itemId = Number(id);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ message: 'Invalid product ID' }, { status: 400 });
    }

    const body = await request.json();
    const data = updateSchema.parse(body);

    const existing = db.prepare('SELECT id FROM inventory WHERE id = ?').get(itemId);
    if (!existing) return NextResponse.json({ message: 'Product not found' }, { status: 404 });

    const updates: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) { updates.push('product_name = ?'); values.push(data.name); }
    if (data.sku !== undefined) { updates.push('sku = ?'); values.push(data.sku); }
    if (data.stock !== undefined) { updates.push('quantity = ?'); values.push(data.stock); }
    if (data.unit !== undefined) { updates.push('unit = ?'); values.push(data.unit); }
    if (data.minimum !== undefined) { updates.push('low_stock_threshold = ?'); values.push(data.minimum); }
    if (data.cost_price !== undefined) { updates.push('cost_price = ?'); values.push(data.cost_price); }

    if (updates.length > 0) {
      updates.push('updated_at = datetime(\'now\')');
      values.push(itemId);
      db.prepare(`UPDATE inventory SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    }

    const row = db.prepare(
      `SELECT id, product_name AS name, sku, quantity, unit, low_stock_threshold AS minimum, cost_price, updated_at
       FROM inventory WHERE id = ?`
    ).get(itemId);

    return NextResponse.json({ message: 'Product updated successfully', data: row });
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
    const itemId = Number(id);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ message: 'Invalid product ID' }, { status: 400 });
    }

    const body = await request.json();
    const { quantity } = restockSchema.parse(body);

    const existing = db.prepare('SELECT id FROM inventory WHERE id = ?').get(itemId);
    if (!existing) return NextResponse.json({ message: 'Product not found' }, { status: 404 });

    db.prepare(
      `UPDATE inventory SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?`
    ).run(quantity, itemId);

    const row = db.prepare(
      `SELECT id, product_name AS name, quantity FROM inventory WHERE id = ?`
    ).get(itemId);

    return NextResponse.json({ message: 'Stock updated successfully', data: row });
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
    const itemId = Number(id);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ message: 'Invalid product ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM inventory WHERE id = ?').run(itemId);
    if (result.changes === 0) return NextResponse.json({ message: 'Product not found' }, { status: 404 });

    return NextResponse.json({ message: 'Product deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}