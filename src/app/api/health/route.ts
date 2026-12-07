import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    db.prepare('SELECT 1').get();
    return NextResponse.json({ status: 'ok', message: 'Salon Management API is running', database: 'connected' });
  } catch (error) {
    console.error('SQLite health check failed:', error);
    return NextResponse.json(
      {
        status: 'degraded',
        message: 'API is running, but SQLite could not be reached.',
        database: 'disconnected',
        code: 'DB_CONNECTION_FAILED',
      },
      { status: 503 }
    );
  }
}