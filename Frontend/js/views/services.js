import { t } from "../core/i18n.js";
import { $, esc, money, nameOf, catOf, emptyRow } from "../core/utils.js";
import { state, serviceById, addService, setServicePrice } from "../core/store.js";
import { openForm, toast } from "../core/ui.js";

export function init() {
  $("#servicePageSearch").addEventListener("input", render);
  $("#addServiceBtn").addEventListener("click", () => openForm({
    eyebrowKey: "services.eyebrow", titleKey: "services.add",
    fields: [
      { name: "name", labelKey: "services.fName", required: true, placeholderKey: "services.fNamePh" },
      { name: "category", labelKey: "services.colCategory", required: true, placeholderKey: "services.fCategoryPh" },
      { name: "duration", labelKey: "services.fDuration", type: "number", required: true, min: 1, value: 30 },
      { name: "price", labelKey: "services.fPrice", type: "number", required: true, min: 0, value: 500 }
    ],
    onSubmit: d => { addService(d); toast(t("common.added")); }
  }));
  $("#servicesBody").addEventListener("click", e => {
    const b = e.target.closest("[data-edit]"); if (!b) return;
    const s = serviceById(Number(b.dataset.edit));
    openForm({
      eyebrowKey: "services.eyebrow", titleKey: "services.editTitle", titleParams: { name: nameOf(s) },
      fields: [{ name: "price", labelKey: "services.fPriceNew", type: "number", required: true, min: 0, value: s.price }],
      onSubmit: d => { setServicePrice(s.id, d.price); toast(t("services.toastPrice")); }
    });
  });
}

export function render() {
  const term = $("#servicePageSearch").value.trim().toLowerCase();
  const rows = state.services.filter(s => `${nameOf(s)} ${catOf(s)}`.toLowerCase().includes(term));
  $("#servicesBody").innerHTML = rows.map(s =>
    `<tr><td>${esc(nameOf(s))}</td><td>${esc(catOf(s))}</td><td>${esc(t("time.minutes", { n: s.duration }))}</td><td><strong>${money(s.price)}</strong></td><td><button class="table-action" data-edit="${s.id}">${esc(t("services.editPrice"))}</button></td></tr>`
  ).join("") || emptyRow(5, "services.noMatch");
}
