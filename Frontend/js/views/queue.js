import { t, num, numId, fmtTime } from "../core/i18n.js";
import { $, esc, nameOf, clientCell, statusPill, emptyRow, setText } from "../core/utils.js";
import { state, queueCount, customerById, serviceById, staffById, addWalkin, setQueueStatus, addBooking, checkInBooking, cancelBooking } from "../core/store.js";
import { staffOptions, serviceOptions, optionsHTML } from "../core/options.js";
import { openForm, toast } from "../core/ui.js";

export function openWalkin() {
  openForm({
    eyebrowKey: "queue.eyebrow", titleKey: "queue.addWalkin", submitKey: "queue.addToQueue",
    fields: [
      { name: "name", labelKey: "queue.clientName", required: true, placeholderKey: "queue.clientNamePh" },
      { name: "phone", labelKey: "common.phone", type: "tel", placeholderKey: "common.phonePh" },
      { name: "serviceId", labelKey: "queue.service", type: "select", options: serviceOptions() },
      { name: "staffId", labelKey: "queue.preferredBarber", type: "select", options: staffOptions() }
    ],
    onSubmit: d => { const c = addWalkin(d); toast(t("queue.toastAdded", { name: nameOf(c) })); }
  });
}

function openBooking() {
  openForm({
    eyebrowKey: "queue.eyebrow", titleKey: "queue.newBooking", submitKey: "queue.saveBooking",
    fields: [
      { name: "name", labelKey: "queue.clientName", required: true, placeholderKey: "queue.clientNamePh" },
      { name: "phone", labelKey: "common.phone", type: "tel", placeholderKey: "common.phonePh" },
      { name: "serviceId", labelKey: "queue.service", type: "select", options: serviceOptions() },
      { name: "staffId", labelKey: "queue.preferredBarber", type: "select", options: staffOptions() },
      { name: "time", labelKey: "queue.time", type: "time", required: true, value: "20:30" }
    ],
    onSubmit: d => { addBooking(d); toast(t("queue.toastBooked")); }
  });
}

export function init() {
  $("#addWalkinTop").addEventListener("click", openWalkin);
  $("#addBookingBtn").addEventListener("click", openBooking);
  $("#queueSearch").addEventListener("input", render);
  $("#queueFilter").addEventListener("change", render);

  $("#fullQueueBody").addEventListener("click", e => {
    const b = e.target.closest("[data-qa]"); if (!b) return;
    const id = Number(b.dataset.id);
    const status = { start: "in_service", complete: "completed", cancel: "cancelled" }[b.dataset.qa];
    setQueueStatus(id, status);
    toast(t("queue.toastStatus", { status: { k: "status." + status } }));
  });
  $("#bookingBody").addEventListener("click", e => {
    const b = e.target.closest("[data-ba]"); if (!b) return;
    const id = Number(b.dataset.id);
    if (b.dataset.ba === "checkin") { checkInBooking(id); toast(t("queue.toastCheckedIn")); }
    else cancelBooking(id);
  });
}

export function render() {
  setText("#queueNavCount", num(queueCount("waiting") + queueCount("in_service")));
  setText("#qWaiting", num(queueCount("waiting")));
  setText("#qServing", num(queueCount("in_service")));
  setText("#qCompleted", num(25 + queueCount("completed")));

  const filterEl = $("#queueFilter"), prev = filterEl.value || "all";
  filterEl.innerHTML = optionsHTML([{ value: "all", label: t("queue.allStatuses") }, ...["waiting", "in_service", "completed", "cancelled"].map(s => ({ value: s, label: t("status." + s) }))], prev);

  const term = $("#queueSearch").value.trim().toLowerCase(), filter = filterEl.value;
  const rows = state.queue.filter(q => {
    const c = customerById(q.customerId);
    const hay = `${nameOf(c)} ${c.phone} ${nameOf(serviceById(q.serviceId))} ${q.staffId ? nameOf(staffById(q.staffId)) : ""}`.toLowerCase();
    return hay.includes(term) && (filter === "all" || q.status === filter);
  });
  $("#fullQueueBody").innerHTML = rows.map((q, i) => {
    const c = customerById(q.customerId);
    const action = q.status === "waiting"
      ? `<button class="table-action" data-qa="start" data-id="${q.id}">${esc(t("queue.start"))}</button><button class="table-action danger" data-qa="cancel" data-id="${q.id}">${esc(t("common.cancel"))}</button>`
      : q.status === "in_service" ? `<button class="table-action" data-qa="complete" data-id="${q.id}">${esc(t("queue.complete"))}</button>` : "—";
    return `<tr><td>#${numId(q.token)}</td><td>${clientCell(nameOf(c), i)}<small class="table-subtext">${esc(c.phone || t("queue.noPhone"))}</small></td><td>${esc(nameOf(serviceById(q.serviceId)))}</td><td>${esc(q.staffId ? nameOf(staffById(q.staffId)) : t("common.anyBarber"))}</td><td>${esc(fmtTime(q.arrival))}</td><td>${statusPill(q.status)}</td><td>${action}</td></tr>`;
  }).join("") || emptyRow(7, "queue.noMatch");

  $("#bookingBody").innerHTML = state.bookings.map((b, i) => {
    const action = b.status === "booked"
      ? `<button class="table-action" data-ba="checkin" data-id="${b.id}">${esc(t("queue.checkIn"))}</button><button class="table-action danger" data-ba="cancel" data-id="${b.id}">${esc(t("common.cancel"))}</button>` : "—";
    return `<tr><td>${esc(fmtTime(b.time))}</td><td>${clientCell(nameOf(customerById(b.customerId)), i)}</td><td>${esc(nameOf(serviceById(b.serviceId)))}</td><td>${esc(b.staffId ? nameOf(staffById(b.staffId)) : t("common.anyBarber"))}</td><td>${statusPill(b.status)}</td><td>${action}</td></tr>`;
  }).join("") || emptyRow(6, "queue.noBookings");
}
