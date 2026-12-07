import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const itemId = Number(id);

    if (!Number.isSafeInteger(itemId) || itemId <= 0) {
      return NextResponse.json({ message: 'Invalid invoice item ID' }, { status: 400 });
    }

    const result = db.prepare('DELETE FROM invoice_items WHERE id = ?').run(itemId);
    if (result.changes === 0) return NextResponse.json({ message: 'Invoice item not found' }, { status: 404 });

    return NextResponse.json({ message: 'Invoice item deleted' });
  } catch (error) {
    return handleApiError(error);
  }
}