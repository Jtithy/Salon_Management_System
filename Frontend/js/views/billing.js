import { t, numId } from "../core/i18n.js";
import { $, esc, money, nameOf, catOf, statusPill, emptyRow, setText } from "../core/utils.js";
import { state, CHANNELS, serviceById, customerById, dueInvoices, completeBill, collectDue } from "../core/store.js";
import { staffOptions, channelOptions, optionsHTML } from "../core/options.js";
import { toast } from "../core/ui.js";

const bill = { items: [], method: "cash", touched: false };
const ICON = { cash: "৳", bkash: "b", nagad: "N", card: "▤" };

const subtotal = () => bill.items.reduce((s, id) => s + (serviceById(id)?.price || 0), 0);
const discount = () => Math.min(Math.max(0, Number($("#discountInput").value) || 0), subtotal());
const total = () => subtotal() - discount();

function resetBill() {
  bill.items = []; bill.touched = false;
  $("#billCustomer").value = ""; $("#discountInput").value = "0"; $("#amountPaid").value = "";
}

export function openDues(term = "") {
  $("#duesSearch").value = term;
  renderDues();
  $("#duesModal").showModal();
}

export function init() {
  $("#duesBtn").addEventListener("click", () => openDues());
  $("#duesShortcut").addEventListener("click", () => openDues());
  $("#serviceSearch").addEventListener("input", renderServices);

  $("#serviceGrid").addEventListener("click", e => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    bill.items.push(Number(b.dataset.add)); bill.touched = false;
    renderBill();
    toast(t("billing.toastAdded", { name: nameOf(serviceById(Number(b.dataset.add))) }));
  });
  $("#billItems").addEventListener("click", e => {
    const b = e.target.closest("[data-remove]"); if (!b) return;
    bill.items.splice(Number(b.dataset.remove), 1); bill.touched = false; renderBill();
  });
  $("#discountInput").addEventListener("input", () => { bill.touched = false; renderBill(); });
  $("#amountPaid").addEventListener("input", () => { bill.touched = true; renderDue(); });
  $("#paymentMethods").addEventListener("click", e => {
    const b = e.target.closest("[data-method]"); if (!b) return;
    bill.method = b.dataset.method; renderMethods();
  });
  $("#clearBill").addEventListener("click", () => { resetBill(); renderBill(); toast(t("billing.toastCleared")); });
  $("#completeBill").addEventListener("click", complete);

  $("#duesSearch").addEventListener("input", renderDues);
  $("#duesBody").addEventListener("click", e => {
    const b = e.target.closest("[data-collect]"); if (!b) return;
    const id = Number(b.dataset.collect);
    const amount = Number(b.closest("tr").querySelector("input").value);
    const paid = collectDue(id, amount, $("#duesMethod").value);
    if (paid > 0) toast(t("billing.toastCollected", { amount: money(paid) }));
    else toast(t("billing.invalidAmount"), "error");
  });
}

export function complete() {
  if (!bill.items.length) return toast(t("billing.errNoItems"), "error");
  const customerText = $("#billCustomer").value.trim();
  if (!customerText) return toast(t("billing.errNoCustomer"), "error");
  const inv = completeBill({
    customerText, serviceIds: bill.items, discount: discount(), method: bill.method,
    paid: Number($("#amountPaid").value) || 0, staffId: $("#billStylist").value
  });
  resetBill();
  renderBill();
  toast(inv.due > 0 ? t("billing.toastDone", { id: { ref: inv.id }, due: money(inv.due) }) : t("billing.toastPaid", { id: { ref: inv.id } }));
}

function renderServices() {
  const term = $("#serviceSearch").value.trim().toLowerCase();
  const list = state.services.filter(s => `${nameOf(s)} ${catOf(s)}`.toLowerCase().includes(term));
  $("#serviceGrid").innerHTML = list.map(s => `<button class="service-card" data-add="${s.id}"><span class="service-emoji">${esc(s.icon)}</span><strong>${esc(nameOf(s))}</strong><small>${t("time.minutes", { n: s.duration })} · ${esc(catOf(s))}</small><b>${money(s.price)}</b></button>`).join("") || `<p class="empty-state">${esc(t("billing.noServices"))}</p>`;
}

function renderMethods() {
  $("#paymentMethods").innerHTML = CHANNELS.map(c => `<button type="button" class="payment-method${bill.method === c ? " selected" : ""}" data-method="${c}">${ICON[c]}<span>${esc(t("pay." + c))}</span></button>`).join("");
}

function renderDue() {
  const paid = Math.max(0, Number($("#amountPaid").value) || 0);
  setText("#dueAmount", money(Math.max(0, total() - paid)));
}

function renderBill() {
  $("#billItems").innerHTML = bill.items.map((id, i) => {
    const s = serviceById(id);
    return `<div class="bill-item"><div><strong>${esc(nameOf(s))}</strong><small>${t("time.minutes", { n: s.duration })}</small></div><b>${money(s.price)}</b><button class="remove-item" data-remove="${i}" aria-label="${esc(t("common.remove"))}">×</button></div>`;
  }).join("") || `<div class="empty-state">${esc(t("billing.empty"))}</div>`;
  setText("#billSubtotal", money(subtotal()));
  setText("#billDiscount", `− ${money(discount())}`);
  setText("#billTotal", money(total()));
  if (!bill.touched) $("#amountPaid").value = bill.items.length ? total() : "";
  renderDue();
}

function renderDues() {
  const term = $("#duesSearch").value.trim().toLowerCase();
  const rows = dueInvoices().filter(i => {
    const c = customerById(i.customerId);
    return `${i.id} ${nameOf(c)} ${c.phone}`.toLowerCase().includes(term);
  });
  $("#duesBody").innerHTML = rows.map(i => {
    const c = customerById(i.customerId);
    return `<tr><td>#${numId(i.id)}</td><td>${esc(nameOf(c))}<small class="table-subtext">${esc(c.phone)}</small></td><td><strong>${money(i.due)}</strong></td><td><div class="collect-cell"><input type="number" min="1" max="${i.due}" value="${i.due}"><button class="table-action" data-collect="${i.id}">${esc(t("billing.collect"))}</button></div></td></tr>`;
  }).join("") || emptyRow(4, "billing.noDues");
}

function renderInvoices() {
  $("#invoiceBody").innerHTML = state.invoices.slice().reverse().map(i =>
    `<tr><td>#${numId(i.id)}</td><td>${esc(nameOf(customerById(i.customerId)))}</td><td>${money(i.total)}</td><td>${money(i.paid)} <small class="muted-heading">· ${esc(t("pay." + i.method))}</small></td><td>${money(i.due)}</td><td>${statusPill(i.due > 0 ? "due" : "paid")}</td></tr>`
  ).join("") || emptyRow(6, "billing.noInvoices");
}

export function render() {
  renderServices();
  renderMethods();
  renderBill();
  renderInvoices();
  const sel = $("#billStylist"), prev = sel.value;
  sel.innerHTML = optionsHTML(staffOptions(), prev);
  const dl = $("#customerList");
  dl.innerHTML = state.customers.map(c => `<option value="${esc(nameOf(c))}">${esc(c.phone)}</option>`).join("");
  const dm = $("#duesMethod"), pm = dm.value || "cash";
  dm.innerHTML = optionsHTML(channelOptions(), pm);
  if ($("#duesModal").open) renderDues();
}
