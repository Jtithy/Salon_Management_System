import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { handleApiError } from '@/lib/api';
import { verifyToken } from '@/app/api/auth/login/route';

async function getUserId(request: Request): Promise<number | null> {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  
  const tokenMatch = cookieHeader.match(/gd03\.token=([^;]+)/);
  if (!tokenMatch) return null;
  
  const token = tokenMatch[1];
  const payload = verifyToken(token);
  if (!payload) return null;
  
  const user = db.prepare(`SELECT id FROM users WHERE email = ?`).get(payload.email) as { id: number } | undefined;
  return user?.id || null;
}

function generateNotifications(userId: number) {
  const notifications = [];
  const now = new Date().toISOString();

  // 1. Low stock items
  const lowStockItems = db.prepare(
    `SELECT product_name, quantity, low_stock_threshold 
     FROM inventory WHERE quantity <= low_stock_threshold LIMIT 3`
  ).all() as { product_name: string; quantity: number; low_stock_threshold: number }[];

  lowStockItems.forEach(item => {
    notifications.push({
      user_id: userId,
      type: 'low_stock',
      title: `Low stock: ${item.product_name}`,
      detail: `${item.quantity} left (threshold: ${item.low_stock_threshold})`,
      href: '/inventory',
      created_at: now,
    });
  });

  // 2. Due invoices
  const dueInvoices = db.prepare(
    `SELECT i.invoice_number, c.full_name, i.total, i.paid_amount
     FROM invoices i
     LEFT JOIN customers c ON i.customer_id = c.id
     WHERE i.status IN ('due', 'partial')
     ORDER BY i.created_at DESC LIMIT 3`
  ).all() as { invoice_number: string; full_name: string; total: number; paid_amount: number }[];

  dueInvoices.forEach(inv => {
    notifications.push({
      user_id: userId,
      type: 'due_invoice',
      title: `Due: ${inv.invoice_number}`,
      detail: `${inv.full_name || 'Unknown'} · ${inv.total - inv.paid_amount} remaining`,
      href: '/billing',
      created_at: now,
    });
  });

  // 3. Waiting queue
  const waitingQueue = db.prepare(
    `SELECT q.token, c.full_name, s.name as service_name
     FROM queue q
     LEFT JOIN customers c ON q.customer_id = c.id
     LEFT JOIN services s ON q.service_id = s.id
     WHERE q.status = 'waiting'
     ORDER BY q.arrival ASC LIMIT 3`
  ).all() as { token: number; full_name: string; service_name: string }[];

  waitingQueue.forEach(q => {
    notifications.push({
      user_id: userId,
      type: 'waiting_queue',
      title: `Token #${q.token} waiting`,
      detail: `${q.full_name || 'Unknown'} · ${q.service_name || 'Service'}`,
      href: '/queue',
      created_at: now,
    });
  });

  // 4. Today's appointments
  const todayAppointments = db.prepare(
    `SELECT a.id, c.full_name, s.name as service_name, a.appointment_at
     FROM appointments a
     LEFT JOIN customers c ON a.customer_id = c.id
     LEFT JOIN services s ON a.service_id = s.id
     WHERE date(a.appointment_at) = date('now') AND a.status = 'waiting'
     ORDER BY a.appointment_at ASC LIMIT 3`
  ).all() as { id: number; full_name: string; service_name: string; appointment_at: string }[];

  todayAppointments.forEach(a => {
    notifications.push({
      user_id: userId,
      type: 'appointment',
      title: `Appointment: ${a.full_name || 'Unknown'}`,
      detail: `${a.service_name || 'Service'} at ${new Date(a.appointment_at).toLocaleTimeString()}`,
      href: '/queue',
      created_at: now,
    });
  });

  return notifications;
}

export async function GET(request: Request) {
  try {
    const userId = await getUserId(request);
    if (!userId) {
      return NextResponse.json({ data: { count: 0, items: [] } });
    }

    // Generate fresh notifications based on current DB state
    const newNotifications = generateNotifications(userId);
    
    // Insert new notifications (avoid duplicates by checking recent ones)
    for (const n of newNotifications) {
      const exists = db.prepare(
        `SELECT 1 FROM notifications 
         WHERE user_id = ? AND type = ? AND title = ? AND created_at > datetime('now', '-1 hour')
         LIMIT 1`
      ).get(n.user_id, n.type, n.title);
      
      if (!exists) {
        db.prepare(
          `INSERT INTO notifications (user_id, type, title, detail, href, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(n.user_id, n.type, n.title, n.detail, n.href, n.created_at);
      }
    }

    // Get unread count
    const unreadCount = db.prepare(
      `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0`
    ).get(userId) as { count: number };

    // Get recent notifications (read + unread)
    const items = db.prepare(
      `SELECT id, type, title, detail, href, is_read, created_at
       FROM notifications WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 20`
    ).all(userId);

    return NextResponse.json({ 
      data: {
        count: unreadCount?.count || 0,
        items,
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const userId = await getUserId(request);
    if (!userId) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { notificationIds, markAllAsRead } = body;

    if (markAllAsRead) {
      db.prepare(
        `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`
      ).run(userId);
    } else if (notificationIds && Array.isArray(notificationIds) && notificationIds.length > 0) {
      const placeholders = notificationIds.map(() => '?').join(',');
      db.prepare(
        `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND id IN (${placeholders})`
      ).run(userId, ...notificationIds);
    }

    // Return updated unread count
    const unreadCount = db.prepare(
      `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0`
    ).get(userId) as { count: number };

    return NextResponse.json({ 
      success: true, 
      unreadCount: unreadCount?.count || 0 
    });
  } catch (error) {
    return handleApiError(error);
  }
}