import { t, num } from "../core/i18n.js";
import { $, esc, money, nameOf, roleOf, clientCell, statusPill, setText } from "../core/utils.js";
import { state, onDuty, commissionOf, commissionTotal, toggleDuty, addStaff } from "../core/store.js";
import { openForm, toast } from "../core/ui.js";

export function init() {
  $("#addStaffBtn").addEventListener("click", () => openForm({
    eyebrowKey: "staff.eyebrow", titleKey: "staff.add",
    fields: [
      { name: "name", labelKey: "common.name", required: true, placeholderKey: "staff.namePh" },
      { name: "role", labelKey: "staff.colRole", required: true, placeholderKey: "staff.rolePh" },
      { name: "commission", labelKey: "staff.fRate", type: "number", required: true, min: 0, value: 12 }
    ],
    onSubmit: d => { addStaff(d); toast(t("common.added")); }
  }));
  $("#staffBody").addEventListener("click", e => {
    const b = e.target.closest("[data-duty]"); if (b) toggleDuty(b.dataset.duty);
  });
}

export function render() {
  setText("#staffTotal", num(state.staff.length));
  setText("#staffDuty", num(onDuty().length));
  setText("#commissionTotal", money(commissionTotal()));
  $("#staffBody").innerHTML = state.staff.map((s, i) =>
    `<tr><td>${clientCell(nameOf(s), i)}</td><td>${esc(roleOf(s))}</td><td>${statusPill(s.status)}</td><td>${num(s.commission)}%</td><td><strong>${money(commissionOf(s))}</strong></td><td><button class="table-action" data-duty="${s.id}">${esc(t(s.status === "on_duty" ? "staff.markOff" : "staff.markOn"))}</button></td></tr>`
  ).join("");
}
