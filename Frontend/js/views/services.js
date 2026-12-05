import { t } from "../core/i18n.js";
import { $, esc, money, nameOf, catOf, emptyRow } from "../core/utils.js";
import { state, serviceById, addService, setServicePrice } from "../core/store.js";
import { openForm, toast } from "../core/ui.js";
import { api } from "../core/api.js";

let dbServices = [];
let databaseMode = false;

async function refreshServices() {
  const result = await api.services();
  dbServices = result.data || [];
  databaseMode = true;
  render();
}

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
    onSubmit: async d => {
      if (databaseMode) {
        try {
          await api.createService({ ...d, duration: Number(d.duration), price: Number(d.price) });
          await refreshServices();
          toast(t("common.added"));
          return true;
        } catch (error) { toast(error.message, "error"); return false; }
      }
      addService(d); toast(t("common.added")); return true;
    }
  }));
  $("#servicesBody").addEventListener("click", e => {
    const b = e.target.closest("[data-edit]"); if (!b) return;
    const id = Number(b.dataset.edit);
    const service = databaseMode ? dbServices.find(s => Number(s.id) === id) : serviceById(id);
    if (!service) return;
    openForm({
      eyebrowKey: "services.eyebrow", titleKey: "services.editTitle", titleParams: { name: nameOf(service) },
      fields: [{ name: "price", labelKey: "services.fPriceNew", type: "number", required: true, min: 0, value: service.price }],
      onSubmit: async d => {
        if (databaseMode) {
          try {
            await api.updateServicePrice(id, Number(d.price));
            await refreshServices();
            toast(t("services.toastPrice"));
            return true;
          } catch (error) { toast(error.message, "error"); return false; }
        }
        setServicePrice(id, d.price); toast(t("services.toastPrice")); return true;
      }
    });
  });
  refreshServices().catch(error => {
    databaseMode = false;
    toast(`Database mode unavailable: ${error.message}. Showing demo services.`, "error");
    render();
  });
}

export function render() {
  const term = $("#servicePageSearch").value.trim().toLowerCase();
  const source = databaseMode ? dbServices : state.services;
  const rows = source.filter(s => `${nameOf(s)} ${catOf(s)}`.toLowerCase().includes(term));
  $("#servicesBody").innerHTML = rows.map(s =>
    `<tr><td>${esc(nameOf(s))}</td><td>${esc(catOf(s))}</td><td>${esc(t("time.minutes", { n: s.duration }))}</td><td><strong>${money(s.price)}</strong></td><td><button class="table-action" data-edit="${s.id}">${esc(t("services.editPrice"))}</button></td></tr>`
  ).join("") || emptyRow(5, "services.noMatch");
}
