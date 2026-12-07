/* In-memory state, selectors and actions. Every action ends with commit() so the UI re-renders. */
import { createSeed } from "./seed.js";
import { nameOf, nameRef } from "./utils.js";

export const CHANNELS = ["cash", "bkash", "nagad", "card"];
export const state = createSeed();

const listeners = [];
export const subscribe = fn => listeners.push(fn);
export const commit = () => listeners.forEach(fn => fn());

/* ---------- selectors ---------- */
export const customerById = id => state.customers.find(c => c.id === id);
export const serviceById = id => state.services.find(s => s.id === id);
export const staffById = id => state.staff.find(s => s.id === id);

export function channelTotals() {
  const totals = { ...state.baseChannels };
  state.payments.forEach(p => { totals[p.method] = (totals[p.method] || 0) + p.amount; });
  return totals;
}
export const revenue = () => Object.values(channelTotals()).reduce((a, b) => a + b, 0);
export const dueInvoices = () => state.invoices.filter(i => i.due > 0);
export const duesTotal = () => dueInvoices().reduce((s, i) => s + i.due, 0);
export const clientsServed = () => state.baseClients + state.invoices.filter(i => !i.seed).length;
export const queueCount = status => state.queue.filter(q => q.status === status).length;
export const lowStock = () => state.products.filter(p => p.stock < p.minimum);
export const onDuty = () => state.staff.filter(s => s.status === "on_duty");
export const commissionOf = s => s.baseEarnings + Math.round(state.invoices
  .filter(i => !i.seed && i.staffId === s.id).reduce((sum, i) => sum + i.total * s.commission / 100, 0));
export const commissionTotal = () => state.staff.reduce((sum, s) => sum + commissionOf(s), 0);

/* ---------- helpers ---------- */
export function addActivity(key, params = {}, icon = "✓") {
  state.activity.unshift({ icon, key, params, ago: 0 });
  state.activity.splice(6);
}
export function findCustomer(text) {
  const raw = String(text || "").trim().toLowerCase();
  if (!raw) return null;
  const phone = raw.match(/01\d{9}/)?.[0];
  return state.customers.find(c => (phone && c.phone === phone) || nameOf(c).toLowerCase() === raw || c.phone === raw) || null;
}
function ensureCustomer(name, phone) {
  const found = (phone && state.customers.find(c => c.phone === phone)) || findCustomer(name);
  if (found) return found;
  const c = { id: state.seq.customer++, name: name || phone, phone: phone || "", visits: 0, spend: 0, lastTs: null };
  state.customers.unshift(c);
  return c;
}

/* ---------- queue & bookings ---------- */
export function addWalkin({ name, phone, serviceId, staffId }) {
  const c = ensureCustomer(name.trim(), phone.trim());
  const token = state.seq.token++;
  state.queue.push({ id: token, token, customerId: c.id, serviceId: Number(serviceId), staffId: staffId || null, arrival: new Date(), status: "waiting" });
  addActivity("activity.walkinAdded", { name: nameRef(c), service: nameRef(serviceById(Number(serviceId))) }, "＋");
  commit();
  return c;
}
export function setQueueStatus(id, status) {
  const q = state.queue.find(x => x.id === id);
  if (!q) return;
  q.status = status;
  addActivity("activity.queueUpdated", { name: nameRef(customerById(q.customerId)), status: { k: "status." + status } }, "✓");
  commit();
}
export function addBooking({ name, phone, serviceId, staffId, time }) {
  const c = ensureCustomer(name.trim(), phone.trim());
  const [h, m] = time.split(":").map(Number);
  const when = new Date(); when.setHours(h, m, 0, 0);
  state.bookings.push({ id: state.seq.booking++, customerId: c.id, serviceId: Number(serviceId), staffId: staffId || null, time: when, status: "booked" });
  state.bookings.sort((a, b) => a.time - b.time);
  addActivity("activity.bookingAdded", { name: nameRef(c) }, "▦");
  commit();
}
export function checkInBooking(id) {
  const b = state.bookings.find(x => x.id === id);
  if (!b) return;
  b.status = "checked_in";
  const token = state.seq.token++;
  state.queue.push({ id: token, token, customerId: b.customerId, serviceId: b.serviceId, staffId: b.staffId, arrival: new Date(), status: "waiting" });
  addActivity("activity.walkinAdded", { name: nameRef(customerById(b.customerId)), service: nameRef(serviceById(b.serviceId)) }, "＋");
  commit();
}
export function cancelBooking(id) {
  const b = state.bookings.find(x => x.id === id);
  if (b) { b.status = "cancelled"; commit(); }
}

/* ---------- master data ---------- */
export function addCustomer({ name, phone }) {
  if (state.customers.some(c => c.phone === phone.trim())) return false;
  state.customers.unshift({ id: state.seq.customer++, name: name.trim(), phone: phone.trim(), visits: 0, spend: 0, lastTs: null });
  addActivity("activity.customerAdded", { name: name.trim() }, "♙");
  commit();
  return true;
}
export function addService({ name, category, duration, price }) {
  state.services.push({ id: state.seq.service++, name: name.trim(), category: category.trim(), duration: Number(duration), price: Number(price), icon: "✦" });
  commit();
}
export function setServicePrice(id, price) { const s = serviceById(id); if (s) { s.price = Number(price); commit(); } }
export function addStaff({ name, role, commission }) {
  state.staff.push({ id: "s" + state.seq.staff++, name: name.trim(), role: role.trim(), commission: Number(commission), status: "off_duty", baseEarnings: 0 });
  commit();
}
export function toggleDuty(id) { const s = staffById(id); if (s) { s.status = s.status === "on_duty" ? "off_duty" : "on_duty"; commit(); } }
export function addProduct({ name, category, stock, minimum }) {
  state.products.push({ id: state.seq.product++, name: name.trim(), category: category.trim(), stock: Number(stock), minimum: Number(minimum) });
  commit();
}
export function restock(id, qty) { const p = state.products.find(x => x.id === id); if (p) { p.stock += Number(qty); commit(); } }

/* ---------- billing ---------- */
export function completeBill({ customerText, serviceIds, discount, method, paid, staffId }) {
  const phone = customerText.match(/01\d{9}/)?.[0] || "";
  const nameOnly = customerText.replace(phone, "").trim();
  const customer = findCustomer(customerText) || ensureCustomer(nameOnly || phone, phone);
  const subtotal = serviceIds.reduce((s, id) => s + (serviceById(id)?.price || 0), 0);
  const disc = Math.min(Math.max(0, discount), subtotal);
  const total = subtotal - disc;
  const paidNow = Math.min(Math.max(0, paid), total);
  const invoice = { id: state.seq.invoice++, customerId: customer.id, total, paid: paidNow, due: total - paidNow, method, serviceIds: [...serviceIds], staffId: staffId || null, ts: new Date(), seed: false };
  state.invoices.push(invoice);
  if (paidNow > 0) state.payments.push({ amount: paidNow, method });
  customer.visits += 1; customer.spend += paidNow; customer.lastTs = new Date();
  addActivity("activity.billDone", { id: { ref: invoice.id }, name: nameRef(customer), amount: total }, "৳");
  commit();
  return invoice;
}
export function collectDue(invoiceId, amount, method) {
  const inv = state.invoices.find(i => i.id === invoiceId);
  const pay = Math.min(Math.max(0, Number(amount) || 0), inv?.due || 0);
  if (!inv || pay <= 0) return 0;
  inv.due -= pay; inv.paid += pay;
  state.payments.push({ amount: pay, method });
  const c = customerById(inv.customerId); if (c) c.spend += pay;
  addActivity("activity.dueCollected", { id: { ref: inv.id }, name: nameRef(c), amount: pay }, "৳");
  commit();
  return pay;
}
export function closeDay() { state.dayClosed = true; addActivity("activity.dayClosed", {}, "▥"); commit(); }
