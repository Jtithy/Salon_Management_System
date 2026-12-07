import { db } from '../src/lib/db';
import bcrypt from 'bcrypt';

async function seedData() {
  console.log('Seeding database...');

  // Clear existing data (in correct order due to FK constraints)
  db.prepare('DELETE FROM invoice_items').run();
  db.prepare('DELETE FROM invoices').run();
  db.prepare('DELETE FROM queue').run();
  db.prepare('DELETE FROM appointments').run();
  db.prepare('DELETE FROM inventory').run();
  db.prepare('DELETE FROM services').run();
  db.prepare('DELETE FROM staff').run();
  db.prepare('DELETE FROM customers').run();

  // 1. Seed Services
  const services = [
    { name: 'Classic Haircut', description: 'Traditional scissor cut', category: 'Hair', duration_minutes: 30, price: 300, status: 'active' },
    { name: 'Premium Haircut', description: 'Cut with wash & styling', category: 'Hair', duration_minutes: 45, price: 500, status: 'active' },
    { name: 'Beard Trim', description: 'Shape & trim beard', category: 'Grooming', duration_minutes: 15, price: 150, status: 'active' },
    { name: 'Hot Towel Shave', description: 'Traditional straight razor shave', category: 'Shave', duration_minutes: 30, price: 250, status: 'active' },
    { name: 'Hair Wash & Blow Dry', description: 'Shampoo, conditioner, blow dry', category: 'Hair', duration_minutes: 20, price: 200, status: 'active' },
    { name: 'Facial', description: 'Deep cleansing facial', category: 'Skincare', duration_minutes: 40, price: 600, status: 'active' },
    { name: 'Hair Color', description: 'Full hair coloring', category: 'Hair', duration_minutes: 60, price: 1200, status: 'active' },
    { name: 'Head Massage', description: 'Relaxing 15 min head massage', category: 'Spa', duration_minutes: 15, price: 200, status: 'active' },
  ];

  const insertService = db.prepare(`
    INSERT INTO services (name, description, category, duration_minutes, price, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const s of services) {
    insertService.run(s.name, s.description, s.category, s.duration_minutes, s.price, s.status);
  }
  console.log(`Seeded ${services.length} services`);

  // 2. Seed Staff
  const staff = [
    { full_name: 'Rahim Uddin', phone: '01711111111', role: 'Senior Barber', commission_rate: 40, status: 'active' },
    { full_name: 'Karim Hasan', phone: '01722222222', role: 'Barber', commission_rate: 30, status: 'active' },
    { full_name: 'Jamal Ahmed', phone: '01733333333', role: 'Stylist', commission_rate: 35, status: 'active' },
    { full_name: 'Sakib Hossain', phone: '01744444444', role: 'Barber', commission_rate: 30, status: 'off_duty' },
    { full_name: 'Nayeem Ali', phone: '01755555555', role: 'Facial Specialist', commission_rate: 25, status: 'active' },
  ];

  const insertStaff = db.prepare(`
    INSERT INTO staff (full_name, phone, role, commission_rate, status)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const s of staff) {
    insertStaff.run(s.full_name, s.phone, s.role, s.commission_rate, s.status);
  }
  console.log(`Seeded ${staff.length} staff`);

  // 3. Seed Customers
  const customers = [
    { full_name: 'Abdullah Al Mamun', phone: '01811111111', email: 'mamun@email.com', notes: 'Regular customer, prefers Karim', visit_count: 12 },
    { full_name: 'Mohammad Rafiq', phone: '01822222222', email: 'rafiq@email.com', notes: 'Likes premium haircut', visit_count: 8 },
    { full_name: 'Hasan Mahmud', phone: '01833333333', email: 'hasan@email.com', notes: 'Beard trim every 2 weeks', visit_count: 15 },
    { full_name: 'Karim Ullah', phone: '01844444444', email: 'karim@email.com', notes: 'New customer', visit_count: 1 },
    { full_name: 'Rashid Ahmed', phone: '01855555555', email: 'rashid@email.com', notes: 'Prefers hot towel shave', visit_count: 6 },
    { full_name: 'Faruk Hossain', phone: '01866666666', email: 'faruk@email.com', notes: '', visit_count: 3 },
    { full_name: 'Imran Khan', phone: '01877777777', email: 'imran@email.com', notes: 'Hair color monthly', visit_count: 4 },
    { full_name: 'Nazmul Islam', phone: '01888888888', email: 'nazmul@email.com', notes: '', visit_count: 2 },
  ];

  const insertCustomer = db.prepare(`
    INSERT INTO customers (full_name, phone, email, notes, visit_count)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const c of customers) {
    insertCustomer.run(c.full_name, c.phone, c.email, c.notes, c.visit_count);
  }
  console.log(`Seeded ${customers.length} customers`);

  // 4. Seed Inventory
  const inventory = [
    { product_name: 'Matte Hair Wax', sku: 'MHW-100', quantity: 3, unit: 'piece', low_stock_threshold: 5, cost_price: 180 },
    { product_name: 'Shine Pomade', sku: 'SP-200', quantity: 12, unit: 'piece', low_stock_threshold: 5, cost_price: 220 },
    { product_name: 'Beard Oil', sku: 'BO-300', quantity: 8, unit: 'bottle', low_stock_threshold: 5, cost_price: 150 },
    { product_name: 'Aftershave Lotion', sku: 'AL-400', quantity: 20, unit: 'bottle', low_stock_threshold: 10, cost_price: 120 },
    { product_name: 'Hair Gel', sku: 'HG-500', quantity: 15, unit: 'piece', low_stock_threshold: 5, cost_price: 100 },
    { product_name: 'Face Wash', sku: 'FW-600', quantity: 2, unit: 'tube', low_stock_threshold: 5, cost_price: 180 },
    { product_name: 'Talon Comb', sku: 'TC-700', quantity: 25, unit: 'piece', low_stock_threshold: 10, cost_price: 50 },
    { product_name: 'Barber Cape', sku: 'BC-800', quantity: 6, unit: 'piece', low_stock_threshold: 3, cost_price: 300 },
  ];

  const insertInventory = db.prepare(`
    INSERT INTO inventory (product_name, sku, quantity, unit, low_stock_threshold, cost_price)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const i of inventory) {
    insertInventory.run(i.product_name, i.sku, i.quantity, i.unit, i.low_stock_threshold, i.cost_price);
  }
  console.log(`Seeded ${inventory.length} inventory items`);

  // 5. Seed Invoices (with some due/partial for notifications)
  const invoices = [
    { invoice_number: 'INV-20241207-001', customer_id: 1, staff_id: 1, subtotal: 500, discount: 0, total: 500, paid_amount: 500, payment_method: 'cash', status: 'paid', created_at: new Date().toISOString() },
    { invoice_number: 'INV-20241207-002', customer_id: 2, staff_id: 2, subtotal: 800, discount: 50, total: 750, paid_amount: 750, payment_method: 'bkash', status: 'paid', created_at: new Date().toISOString() },
    { invoice_number: 'INV-20241207-003', customer_id: 3, staff_id: 1, subtotal: 300, discount: 0, total: 300, paid_amount: 0, payment_method: 'cash', status: 'due', created_at: new Date().toISOString() },
    { invoice_number: 'INV-20241207-004', customer_id: 4, staff_id: 3, subtotal: 1200, discount: 100, total: 1100, paid_amount: 600, payment_method: 'card', status: 'partial', created_at: new Date().toISOString() },
    { invoice_number: 'INV-20241207-005', customer_id: 5, staff_id: 2, subtotal: 250, discount: 0, total: 250, paid_amount: 250, payment_method: 'nagad', status: 'paid', created_at: new Date().toISOString() },
    { invoice_number: 'INV-20241207-006', customer_id: 1, staff_id: 1, subtotal: 450, discount: 0, total: 450, paid_amount: 0, payment_method: 'cash', status: 'due', created_at: new Date(Date.now() - 86400000).toISOString() }, // yesterday
  ];

  const insertInvoice = db.prepare(`
    INSERT INTO invoices (invoice_number, customer_id, staff_id, subtotal, discount, total, paid_amount, payment_method, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const inv of invoices) {
    insertInvoice.run(inv.invoice_number, inv.customer_id, inv.staff_id, inv.subtotal, inv.discount, inv.total, inv.paid_amount, inv.payment_method, inv.status, inv.created_at);
  }
  console.log(`Seeded ${invoices.length} invoices`);

  // 6. Seed Queue (some waiting for notifications)
  const now = new Date();
  const queue = [
    { token: 1, customer_id: 6, service_id: 1, staff_id: 2, arrival: new Date(now.getTime() - 15 * 60000).toISOString(), status: 'waiting' },
    { token: 2, customer_id: 7, service_id: 2, staff_id: 1, arrival: new Date(now.getTime() - 10 * 60000).toISOString(), status: 'waiting' },
    { token: 3, customer_id: 8, service_id: 3, staff_id: null, arrival: new Date(now.getTime() - 5 * 60000).toISOString(), status: 'waiting' },
    { token: 4, customer_id: 1, service_id: 4, staff_id: 3, arrival: new Date(now.getTime() - 30 * 60000).toISOString(), status: 'in_service' },
    { token: 5, customer_id: 2, service_id: 1, staff_id: 2, arrival: new Date(now.getTime() - 60 * 60000).toISOString(), status: 'completed' },
  ];

  const insertQueue = db.prepare(`
    INSERT INTO queue (token, customer_id, service_id, staff_id, arrival, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const q of queue) {
    insertQueue.run(q.token, q.customer_id, q.service_id, q.staff_id, q.arrival, q.status);
  }
  console.log(`Seeded ${queue.length} queue items`);

  // 7. Seed Appointments (some for today)
  const appointments = [
    { customer_id: 3, service_id: 5, staff_id: 1, appointment_at: new Date(now.getTime() + 2 * 3600000).toISOString(), status: 'waiting', notes: 'Prefers Rahim' },
    { customer_id: 4, service_id: 1, staff_id: 2, appointment_at: new Date(now.getTime() + 4 * 3600000).toISOString(), status: 'waiting', notes: '' },
    { customer_id: 5, service_id: 6, staff_id: 5, appointment_at: new Date(now.getTime() + 6 * 3600000).toISOString(), status: 'waiting', notes: 'Facial specialist needed' },
    { customer_id: 6, service_id: 2, staff_id: 2, appointment_at: new Date(now.getTime() + 24 * 3600000).toISOString(), status: 'booked', notes: 'Tomorrow' },
  ];

  const insertAppointment = db.prepare(`
    INSERT INTO appointments (customer_id, service_id, staff_id, appointment_at, status, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const a of appointments) {
    insertAppointment.run(a.customer_id, a.service_id, a.staff_id, a.appointment_at, a.status, a.notes);
  }
  console.log(`Seeded ${appointments.length} appointments`);

  // 8. Update admin user password hash
  const hash = await bcrypt.hash('admin123', 10);
  db.prepare(`UPDATE users SET password_hash = ? WHERE email = ?`).run(hash, 'admin@salon.local');
  console.log('Updated admin password hash');

  console.log('Database seeding complete!');
}

seedData().catch(console.error);