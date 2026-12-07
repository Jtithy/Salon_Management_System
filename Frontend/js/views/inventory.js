import { t, num } from "../core/i18n.js";
import { $, esc, nameOf, catOf, statusPill } from "../core/utils.js";
import { state, addProduct, restock } from "../core/store.js";
import { openForm, toast } from "../core/ui.js";

export function init() {
  $("#addProductBtn").addEventListener("click", () => openForm({
    eyebrowKey: "inventory.eyebrow", titleKey: "inventory.add",
    fields: [
      { name: "name", labelKey: "inventory.colProduct", required: true, placeholderKey: "inventory.namePh" },
      { name: "category", labelKey: "inventory.colCategory", required: true, placeholderKey: "inventory.catPh" },
      { name: "stock", labelKey: "inventory.fStock", type: "number", required: true, min: 0, value: 10 },
      { name: "minimum", labelKey: "inventory.fMin", type: "number", required: true, min: 0, value: 5 }
    ],
    onSubmit: d => { addProduct(d); toast(t("common.added")); }
  }));
  $("#inventoryBody").addEventListener("click", e => {
    const b = e.target.closest("[data-restock]"); if (!b) return;
    const p = state.products.find(x => x.id === Number(b.dataset.restock));
    openForm({
      eyebrowKey: "inventory.eyebrow", titleKey: "inventory.restockTitle", titleParams: { name: nameOf(p) }, submitKey: "inventory.restock",
      fields: [{ name: "qty", labelKey: "inventory.fQty", type: "number", required: true, min: 1, value: 10 }],
      onSubmit: d => { restock(p.id, d.qty); toast(t("inventory.toastRestocked")); }
    });
  });
}

export function render() {
  $("#inventoryBody").innerHTML = state.products.map(p =>
    `<tr><td><strong>${esc(nameOf(p))}</strong></td><td>${esc(catOf(p))}</td><td>${num(p.stock)}</td><td>${num(p.minimum)}</td><td>${statusPill(p.stock < p.minimum ? "low" : "instock")}</td><td><button class="table-action" data-restock="${p.id}">${esc(t("inventory.restock"))}</button></td></tr>`
  ).join("");
}
